import { requireSupabase } from "./supabase";

const HOST_ID = "host";
const roomChannelName = (code) => `imposter-room-${code.toUpperCase()}`;

function createPeerId() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function report(callback, error) {
  callback?.(error instanceof Error ? error : new Error(String(error)));
}

function sendSignal(channel, payload, onError) {
  channel.send({ type: "broadcast", event: "signal", payload })
    .then((status) => {
      if (status !== "ok") throw new Error(`Room signaling failed: ${status}`);
    })
    .catch((error) => report(onError, error));
}

async function openRoomChannel(code, handlers) {
  const client = requireSupabase();
  const channel = client.channel(roomChannelName(code), {
    config: { broadcast: { self: false } },
  });
  channel.on("broadcast", { event: "signal" }, ({ payload }) => {
    handlers.onSignal(payload);
  });

  await new Promise((resolve, reject) => {
    const timeout = window.setTimeout(
      () => reject(new Error("Could not connect to the room service. Please try again.")),
      12000,
    );
    channel.subscribe((status) => {
      if (status === "SUBSCRIBED") {
        window.clearTimeout(timeout);
        resolve();
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
        window.clearTimeout(timeout);
        reject(new Error(`Room service connection failed: ${status}`));
      }
    });
  }).catch(async (error) => {
    await client.removeChannel(channel);
    throw error;
  });

  return {
    send: (payload) => sendSignal(channel, payload, handlers.onError),
    close: () => client.removeChannel(channel),
  };
}

function createPeerConnection(online) {
  if (!("RTCPeerConnection" in window)) {
    throw new Error("This browser does not support WebRTC multiplayer.");
  }
  const iceServers = online ? [{ urls: "stun:stun.l.google.com:19302" }] : [];
  if (online) {
    const turnUrls = import.meta.env.VITE_TURN_URLS?.split(",").map((url) => url.trim()).filter(Boolean) ?? [];
    const username = import.meta.env.VITE_TURN_USERNAME?.trim();
    const credential = import.meta.env.VITE_TURN_CREDENTIAL?.trim();
    if ((turnUrls.length || username || credential) && !(turnUrls.length && username && credential)) {
      throw new Error("TURN configuration requires VITE_TURN_URLS, VITE_TURN_USERNAME, and VITE_TURN_CREDENTIAL.");
    }
    if (turnUrls.length) iceServers.push({ urls: turnUrls, username, credential });
  }
  return new RTCPeerConnection({ iceServers });
}

function bindDataChannel(peerId, peerConnection, dataChannel, handlers) {
  dataChannel.onopen = () => handlers.onOpen?.(peerId);
  dataChannel.onmessage = ({ data }) => {
    try {
      handlers.onMessage?.(peerId, JSON.parse(data));
    } catch (error) {
      report(handlers.onError, new Error(`Invalid message received: ${error.message}`));
    }
  };
  dataChannel.onclose = () => handlers.onClose?.(peerId);
  dataChannel.onerror = () => handlers.onError?.(new Error("A player connection encountered an error."));

  return {
    send(message) {
      if (dataChannel.readyState !== "open") {
        throw new Error("The player is not connected.");
      }
      dataChannel.send(JSON.stringify(message));
    },
    close() {
      dataChannel.close();
      peerConnection.close();
    },
  };
}

function waitForIceGathering(peerConnection) {
  if (peerConnection.iceGatheringState === "complete") return Promise.resolve();
  return new Promise((resolve, reject) => {
    const timeout = window.setTimeout(() => {
      peerConnection.removeEventListener("icegatheringstatechange", onStateChange);
      reject(new Error("Could not gather local network details for QR pairing."));
    }, 15000);
    const onStateChange = () => {
      if (peerConnection.iceGatheringState === "complete") {
        window.clearTimeout(timeout);
        peerConnection.removeEventListener("icegatheringstatechange", onStateChange);
        resolve();
      }
    };
    peerConnection.addEventListener("icegatheringstatechange", onStateChange);
  });
}

function waitForDataChannelOpen(channel) {
  if (channel.readyState === "open") return Promise.resolve();
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      window.clearTimeout(timeout);
      channel.removeEventListener("open", onOpen);
      channel.removeEventListener("close", onClose);
    };
    const onOpen = () => {
      cleanup();
      resolve();
    };
    const onClose = () => {
      cleanup();
      reject(new Error("LOCAL_CONNECTION_CLOSED"));
    };
    const timeout = window.setTimeout(() => {
      cleanup();
      reject(new Error("LOCAL_CONNECTION_TIMEOUT"));
    }, 20000);
    channel.addEventListener("open", onOpen, { once: true });
    channel.addEventListener("close", onClose, { once: true });
    if (channel.readyState === "open") onOpen();
  });
}

export async function connectOnlineHost(code, handlers) {
  const peerConnections = new Map();
  const dataConnections = new Map();
  const connectedPeers = new Set();
  const connectionTimers = new Map();
  const queuedCandidates = new Map();
  const signaling = await openRoomChannel(code, {
    onError: handlers.onError,
    onSignal: async (signal) => {
      if (!signal || signal.to !== HOST_ID || typeof signal.from !== "string") return;
      try {
        if (signal.type === "offer") {
          if (peerConnections.has(signal.from)) return;
          if (peerConnections.size >= 19) {
            signaling.send({
              type: "room-full",
              from: HOST_ID,
              to: signal.from,
            });
            return;
          }
          const peerConnection = createPeerConnection(true);
          const candidates = queuedCandidates.get(signal.from) ?? [];
          queuedCandidates.delete(signal.from);
          peerConnections.set(signal.from, peerConnection);
          const connectionTimer = window.setTimeout(() => {
            if (connectedPeers.has(signal.from)) return;
            peerConnection.close();
            peerConnections.delete(signal.from);
            dataConnections.delete(signal.from);
            signaling.send({
              type: "connection-timeout",
              from: HOST_ID,
              to: signal.from,
            });
          }, 30000);
          connectionTimers.set(signal.from, connectionTimer);
          peerConnection.onicecandidate = ({ candidate }) => {
            if (candidate) signaling.send({
              type: "candidate",
              from: HOST_ID,
              to: signal.from,
              candidate: candidate.toJSON(),
            });
          };
          peerConnection.ondatachannel = ({ channel }) => {
            const connection = bindDataChannel(signal.from, peerConnection, channel, {
              ...handlers,
              onOpen(peerId) {
                connectedPeers.add(peerId);
                window.clearTimeout(connectionTimers.get(peerId));
                connectionTimers.delete(peerId);
                handlers.onOpen?.(peerId);
              },
              onClose(peerId) {
                connectedPeers.delete(peerId);
                window.clearTimeout(connectionTimers.get(peerId));
                connectionTimers.delete(peerId);
                dataConnections.delete(peerId);
                peerConnections.delete(peerId);
                handlers.onClose?.(peerId);
              },
            });
            dataConnections.set(signal.from, connection);
          };
          await peerConnection.setRemoteDescription(signal.description);
          for (const candidate of candidates) await peerConnection.addIceCandidate(candidate);
          const answer = await peerConnection.createAnswer();
          await peerConnection.setLocalDescription(answer);
          signaling.send({
            type: "answer",
            from: HOST_ID,
            to: signal.from,
            description: peerConnection.localDescription.toJSON(),
          });
        } else if (signal.type === "candidate") {
          const peerConnection = peerConnections.get(signal.from);
          if (peerConnection?.remoteDescription) {
            await peerConnection.addIceCandidate(signal.candidate);
          } else {
            queuedCandidates.set(signal.from, [
              ...(queuedCandidates.get(signal.from) ?? []),
              signal.candidate,
            ]);
          }
        }
      } catch (error) {
        report(handlers.onError, error);
      }
    },
  });

  return {
    send(peerId, message) {
      const peer = dataConnections.get(peerId);
      if (!peer) throw new Error("The player is not connected.");
      peer.send(message);
    },
    broadcast(message) {
      dataConnections.forEach((peer) => peer.send(message));
    },
    close() {
      dataConnections.forEach((peer) => peer.close());
      peerConnections.forEach((peer) => peer.close());
      dataConnections.clear();
      peerConnections.clear();
      connectionTimers.forEach((timer) => window.clearTimeout(timer));
      connectionTimers.clear();
      signaling.close();
    },
  };
}

export async function connectOnlineGuest(code, handlers) {
  const peerId = createPeerId();
  const queuedCandidates = [];
  let remoteDescriptionSet = false;
  let peerConnection;
  let dataConnection;
  let connectionTimer;
  const signaling = await openRoomChannel(code, {
    onError: handlers.onError,
    onSignal: async (signal) => {
      if (!signal || signal.to !== peerId) return;
      try {
        if (signal.type === "answer" && !remoteDescriptionSet) {
          await peerConnection.setRemoteDescription(signal.description);
          remoteDescriptionSet = true;
          for (const candidate of queuedCandidates.splice(0)) {
            await peerConnection.addIceCandidate(candidate);
          }
        } else if (signal.type === "candidate") {
          if (remoteDescriptionSet) await peerConnection.addIceCandidate(signal.candidate);
          else queuedCandidates.push(signal.candidate);
        } else if (signal.type === "room-full") {
          handlers.onError?.(new Error("This room already has 20 players."));
          dataConnection?.close();
          signaling.close();
        } else if (signal.type === "connection-timeout") {
          handlers.onError?.(new Error("The host did not accept the connection in time."));
        }
      } catch (error) {
        report(handlers.onError, error);
      }
    },
  });

  try {
    peerConnection = createPeerConnection(true);
    peerConnection.onicecandidate = ({ candidate }) => {
      if (candidate) signaling.send({
        type: "candidate",
        from: peerId,
        to: HOST_ID,
        candidate: candidate.toJSON(),
      });
    };
    const channel = peerConnection.createDataChannel("imposter-game");
    dataConnection = bindDataChannel(peerId, peerConnection, channel, {
      ...handlers,
      onOpen(openPeerId) {
        window.clearTimeout(connectionTimer);
        handlers.onOpen?.(openPeerId);
      },
    });
    const offer = await peerConnection.createOffer();
    await peerConnection.setLocalDescription(offer);
    signaling.send({
      type: "offer",
      from: peerId,
      to: HOST_ID,
      description: peerConnection.localDescription.toJSON(),
    });
    connectionTimer = window.setTimeout(() => {
      if (channel.readyState === "open") return;
      handlers.onError?.(new Error("Could not connect to the host. Check the room code and network."));
      dataConnection.close();
      signaling.close();
    }, 30000);
  } catch (error) {
    peerConnection?.close();
    await signaling.close();
    throw error;
  }

  return {
    peerId,
    send: (message) => dataConnection.send(message),
    close() {
      window.clearTimeout(connectionTimer);
      dataConnection.close();
      signaling.close();
    },
  };
}

export async function createLocalHostConnection(handlers) {
  const peerId = createPeerId();
  const peerConnection = createPeerConnection(false);
  const channel = peerConnection.createDataChannel("imposter-game");
  const connection = bindDataChannel(peerId, peerConnection, channel, handlers);
  try {
    const offer = await peerConnection.createOffer();
    await peerConnection.setLocalDescription(offer);
    await waitForIceGathering(peerConnection);

    return {
      peerId,
      offer: JSON.stringify({
        kind: "imposter-offer",
        peerId,
        description: peerConnection.localDescription.toJSON(),
      }),
      async acceptAnswer(rawAnswer) {
        let answer;
        try {
          answer = JSON.parse(rawAnswer);
        } catch {
          throw new Error("That QR code does not contain a valid answer.");
        }
        if (answer.kind !== "imposter-answer" || answer.peerId !== peerId || !answer.description) {
          throw new Error("That answer QR code does not match this invitation.");
        }
        await peerConnection.setRemoteDescription(answer.description);
        await waitForDataChannelOpen(channel);
      },
      send: (message) => connection.send(message),
      close: () => connection.close(),
    };
  } catch (error) {
    connection.close();
    throw error;
  }
}

export async function createLocalGuestConnection(rawOffer, handlers) {
  let offer;
  try {
    offer = JSON.parse(rawOffer);
  } catch {
    throw new Error("That QR code does not contain a valid invitation.");
  }
  if (offer.kind !== "imposter-offer" || typeof offer.peerId !== "string" || !offer.description) {
    throw new Error("That QR code is not an Imposter room invitation.");
  }

  const peerConnection = createPeerConnection(false);
  let dataConnection;
  peerConnection.ondatachannel = ({ channel }) => {
    dataConnection = bindDataChannel(offer.peerId, peerConnection, channel, handlers);
  };
  try {
    await peerConnection.setRemoteDescription(offer.description);
    const answer = await peerConnection.createAnswer();
    await peerConnection.setLocalDescription(answer);
    await waitForIceGathering(peerConnection);

    return {
      peerId: offer.peerId,
      answer: JSON.stringify({
        kind: "imposter-answer",
        peerId: offer.peerId,
        description: peerConnection.localDescription.toJSON(),
      }),
      send(message) {
        if (!dataConnection) throw new Error("Waiting for the host to accept your QR code.");
        dataConnection.send(message);
      },
      close() {
        dataConnection?.close();
        if (peerConnection.connectionState !== "closed") peerConnection.close();
      },
    };
  } catch (error) {
    peerConnection.close();
    throw error;
  }
}
