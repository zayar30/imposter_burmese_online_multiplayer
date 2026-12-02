import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { categories, hints } from "../data/burmeseWords";
import QrScanner from "./QrScanner";
import {
  connectOnlineGuest,
  connectOnlineHost,
  createLocalGuestConnection,
  createLocalHostConnection,
} from "../multiplayer/roomTransport";

const translations = {
  en: {
    title: "Play with friends",
    back: "Back",
    online: "Internet room",
    onlineNote: "Requires an internet connection and Supabase project.",
    nearby: "Nearby Wi-Fi room",
    name: "Your name",
    roomCode: "Room code",
    create: "Create room",
    join: "Join room",
    createNearby: "Host nearby room",
    scanInvite: "Scan host QR",
    scanAnswer: "Scan guest answer",
    makeInvite: "Create guest QR",
    lobby: "Room lobby",
    host: "Host",
    waiting: "Waiting for the host to start…",
    connected: "players",
    maxPlayers: "Maximum 20 players",
    imposters: "Imposters",
    start: "Start game",
    reveal: "Tap to reveal your card",
    youAre: "You are",
    imposter: "THE IMPOSTER",
    unknownWord: "You do not know the word",
    secretWord: "Secret word",
    ready: "Start discussion",
    discussion: "Discussion",
    addTime: "+ 30 seconds",
    openVoting: "Start voting",
    voting: "Vote",
    selectPlayer: "Select a player",
    submitVote: "Submit vote",
    waitingVotes: "Waiting for all votes",
    showResults: "Show results",
    result: "Result",
    impostersWere: "The imposter(s) were",
    word: "Word",
    playAgain: "Back to lobby",
    close: "Leave room",
    invalidRoom: "Enter the 8-character room code.",
    enterName: "Enter your name to continue.",
    minimumPlayers: "At least 3 players are required to start.",
    invalidCount: "Choose an imposter count that leaves at least 2 normal players.",
    full: "This room already has 20 players.",
    waitingConnection: "Connecting to the host…",
    connectingGuest: "Connecting to guest…",
    localNote: "All devices must be connected to the host’s Wi-Fi hotspot.",
    localConnectionTimeout: "Couldn’t connect in 20 seconds. Check both phones are on the same Wi-Fi/hotspot, create a new QR, and try again.",
    offlineNote: "For offline play, install or open the PWA on each device before losing internet.",
    scanError: "Could not read that QR code.",
    camera: "Your browser needs camera permission to scan QR codes.",
    scanTitle: "Scan QR code",
    revealResult: "Vote result",
    votes: "votes",
    select: "Select",
    connectionError: "Connection error",
    gameStarted: "This room has already started a game.",
  },
  my: {
    title: "သူငယ်ချင်းများနှင့် ကစားမည်",
    back: "နောက်သို့",
    online: "အင်တာနက်အခန်း",
    onlineNote: "အင်တာနက်ချိတ်ဆက်မှုနှင့် Supabase project လိုအပ်သည်။",
    nearby: "အနီးအနား Wi-Fi အခန်း",
    name: "သင့်အမည်",
    roomCode: "အခန်းကုဒ်",
    create: "အခန်းဖွင့်မည်",
    join: "အခန်းဝင်မည်",
    createNearby: "အနီးအနားအခန်းဖွင့်မည်",
    scanInvite: "အိမ်ရှင် QR ကိုဖတ်မည်",
    scanAnswer: "ဧည့်သည်အဖြေ QR ကိုဖတ်မည်",
    makeInvite: "ဧည့်သည် QR ဖန်တီးမည်",
    lobby: "အခန်းစောင့်ခန်း",
    host: "အိမ်ရှင်",
    waiting: "အိမ်ရှင်စတင်သည်အထိ စောင့်ပါ…",
    connected: "ယောက်",
    maxPlayers: "အများဆုံး ကစားသမား ၂၀ ယောက်",
    imposters: "အတုအယောင်",
    start: "ဂိမ်းစမည်",
    reveal: "ကတ်ကိုနှိပ်၍ကြည့်ပါ",
    youAre: "သင်က",
    imposter: "အတုအယောင်",
    unknownWord: "စကားလုံးကို မသိပါ",
    secretWord: "လျှို့ဝှက်စကားလုံး",
    ready: "ဆွေးနွေးမှုစမည်",
    discussion: "ဆွေးနွေးချိန်",
    addTime: "+ စက္ကန့် ၃၀",
    openVoting: "မဲပေးစမည်",
    voting: "မဲပေးမည်",
    selectPlayer: "ကစားသမားရွေးပါ",
    submitVote: "မဲပေးမည်",
    waitingVotes: "မဲအားလုံးကို စောင့်နေသည်",
    showResults: "ရလဒ်ပြမည်",
    result: "ရလဒ်",
    impostersWere: "အတုအယောင်များမှာ",
    word: "စကားလုံး",
    playAgain: "အခန်းသို့ပြန်မည်",
    close: "အခန်းမှထွက်မည်",
    invalidRoom: "အက္ခရာ ၈ လုံးပါသော အခန်းကုဒ်ထည့်ပါ။",
    enterName: "ဆက်လုပ်ရန် သင့်အမည်ထည့်ပါ။",
    minimumPlayers: "ဂိမ်းစရန် အနည်းဆုံး ကစားသမား ၃ ယောက် လိုအပ်သည်။",
    invalidCount: "ပုံမှန်ကစားသမား အနည်းဆုံး ၂ ယောက်ကျန်မည့် အရေအတွက်ကို ရွေးပါ။",
    full: "အခန်းတွင် ကစားသမား ၂၀ ယောက်ပြည့်နေပါပြီ။",
    waitingConnection: "အိမ်ရှင်နှင့် ချိတ်ဆက်နေသည်…",
    connectingGuest: "ဧည့်သည်နှင့် ချိတ်ဆက်နေသည်…",
    localNote: "စက်အားလုံးသည် အိမ်ရှင်၏ Wi-Fi ဟော့စပေါ့နှင့် ချိတ်ထားရပါမည်။",
    localConnectionTimeout: "စက္ကန့် ၂၀ အတွင်း မချိတ်ဆက်နိုင်ပါ။ ဖုန်းနှစ်လုံးလုံးကို Wi-Fi တစ်ခုတည်းတွင် ချိတ်ပြီး QR အသစ်ဖန်တီးကာ ပြန်ကြိုးစားပါ။",
    offlineNote: "အင်တာနက်မရှိဘဲကစားရန် စက်တိုင်းတွင် PWA ကို ကြိုတင်ဖွင့်ထားပါ။",
    scanError: "QR ကုဒ်ကို ဖတ်၍မရပါ။",
    camera: "QR ဖတ်ရန် ကင်မရာခွင့်ပြုချက် လိုအပ်ပါသည်။",
    scanTitle: "QR ကုဒ်ကိုဖတ်ပါ",
    revealResult: "မဲရလဒ်",
    votes: "မဲ",
    select: "ရွေးမည်",
    connectionError: "ချိတ်ဆက်မှုအမှား",
    gameStarted: "ဂိမ်းစတင်ပြီးဖြစ်သောကြောင့် အခန်းဝင်၍မရပါ။",
  },
};

const ROOM_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function createRoomCode() {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => ROOM_ALPHABET[byte % ROOM_ALPHABET.length]).join("");
}

function shuffled(items) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

export default function MultiplayerScreen({ language, onBack }) {
  const text = translations[language] ?? translations.en;
  const [screen, setScreen] = useState("choose");
  const [mode, setMode] = useState(null);
  const [name, setName] = useState("");
  const [roomCodeInput, setRoomCodeInput] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const [isHost, setIsHost] = useState(false);
  const [players, setPlayers] = useState([]);
  const [imposterCount, setImposterCount] = useState("1");
  const [connecting, setConnecting] = useState(false);
  const [creatingInvite, setCreatingInvite] = useState(false);
  const [error, setError] = useState("");
  const [scanner, setScanner] = useState(null);
  const [inviteQr, setInviteQr] = useState("");
  const [answerQr, setAnswerQr] = useState("");
  const [answerAccepted, setAnswerAccepted] = useState(false);
  const [role, setRole] = useState(null);
  const [revealed, setRevealed] = useState(false);
  const [seconds, setSeconds] = useState(180);
  const [selectedVote, setSelectedVote] = useState("");
  const [hasVoted, setHasVoted] = useState(false);
  const [voteCount, setVoteCount] = useState(0);
  const [result, setResult] = useState(null);

  const isHostRef = useRef(false);
  const playersRef = useRef([]);
  const hostTransportRef = useRef(null);
  const guestTransportRef = useRef(null);
  const localConnectionsRef = useRef(new Map());
  const activeInviteRef = useRef(null);
  const roundStateRef = useRef(null);
  const voteRecordsRef = useRef({});
  const roundStartedRef = useRef(false);
  const pendingNameRef = useRef("");
  const handlersRef = useRef({});
  const closingRef = useRef(false);

  const updatePlayers = (update) => {
    setPlayers((current) => {
      const next = typeof update === "function" ? update(current) : update;
      playersRef.current = next;
      return next;
    });
  };

  const sendToPlayer = (playerId, message) => {
    if (hostTransportRef.current) {
      hostTransportRef.current.send(playerId, message);
      return;
    }
    const connection = localConnectionsRef.current.get(playerId);
    if (!connection) throw new Error("That player is no longer connected.");
    connection.send(message);
  };

  const sendToAll = (message) => {
    if (hostTransportRef.current) {
      hostTransportRef.current.broadcast(message);
      return;
    }
    localConnectionsRef.current.forEach((connection) => connection.send(message));
  };

  const publishLobby = (nextPlayers) => {
    sendToAll({
      type: "lobby",
      players: nextPlayers.map(({ id, name: playerName }) => ({ id, name: playerName })),
    });
  };

  const handleHostMessage = (playerId, message) => {
    if (message?.type === "join") {
      const cleanName = typeof message.name === "string" ? message.name.trim().slice(0, 24) : "";
      if (!cleanName) {
        sendToPlayer(playerId, { type: "join-error", message: text.enterName });
        return;
      }
      const current = playersRef.current;
      if (current.some((player) => player.id === playerId)) return;
      if (screen !== "lobby") {
        sendToPlayer(playerId, { type: "join-error", message: text.gameStarted });
        return;
      }
      if (current.length >= 20) {
        sendToPlayer(playerId, { type: "join-error", message: text.full });
        return;
      }
      const nextPlayers = [...current, { id: playerId, name: cleanName }];
      updatePlayers(nextPlayers);
      publishLobby(nextPlayers);
      return;
    }
    if (message?.type === "vote" && typeof message.targetId === "string") {
      const currentPlayers = playersRef.current;
      const knownVoter = currentPlayers.some((player) => player.id === playerId);
      const knownTarget = currentPlayers.some((player) => player.id === message.targetId);
      if (screen !== "voting" || !knownVoter || !knownTarget || voteRecordsRef.current[playerId]) return;
      const next = { ...voteRecordsRef.current, [playerId]: message.targetId };
      voteRecordsRef.current = next;
      setVoteCount(Object.keys(next).length);
      sendToAll({ type: "vote-count", count: Object.keys(next).length });
    }
  };

  const handleGuestMessage = (_peerId, message) => {
    if (message?.type === "lobby" && Array.isArray(message.players)) {
      updatePlayers(message.players);
    } else if (message?.type === "join-error") {
      setError(message.message || text.connectionError);
      closingRef.current = true;
      guestTransportRef.current?.close();
      guestTransportRef.current = null;
      setScreen("connect");
    } else if (message?.type === "game-start") {
      setRole(message.role);
      setRevealed(false);
      setSeconds(180);
      setHasVoted(false);
      setVoteCount(0);
      setSelectedVote("");
      setScreen("role");
    } else if (message?.type === "phase") {
      setScreen(message.phase);
      if (Number.isFinite(message.seconds)) setSeconds(message.seconds);
      if (message.phase === "voting") setHasVoted(false);
    } else if (message?.type === "time-update" && Number.isFinite(message.seconds)) {
      setSeconds(message.seconds);
    } else if (message?.type === "vote-count" && Number.isFinite(message.count)) {
      setVoteCount(message.count);
    } else if (message?.type === "results") {
      setResult(message.result);
      setScreen("results");
    } else if (message?.type === "reset") {
      setRole(null);
      setResult(null);
      setScreen("lobby");
    }
  };

  const handlerSet = {
    onMessage: (peerId, message) => {
      if (isHostRef.current) handleHostMessage(peerId, message);
      else handleGuestMessage(peerId, message);
    },
    onOpen: (peerId) => {
      if (isHostRef.current) {
        const invite = activeInviteRef.current;
        if (mode === "nearby" && invite?.peerId === peerId) {
          localConnectionsRef.current.set(peerId, invite);
          activeInviteRef.current = null;
          setInviteQr("");
          setAnswerAccepted(false);
        }
        return;
      }
      const connection = guestTransportRef.current;
      if (connection) connection.send({ type: "join", name: pendingNameRef.current });
      setAnswerQr("");
    },
    onClose: (peerId) => {
      if (closingRef.current) return;
      if (isHostRef.current) {
        localConnectionsRef.current.delete(peerId);
        const nextPlayers = playersRef.current.filter((player) => player.id !== peerId);
        updatePlayers(nextPlayers);
        const nextVotes = { ...voteRecordsRef.current };
        delete nextVotes[peerId];
        voteRecordsRef.current = nextVotes;
        setVoteCount(Object.keys(nextVotes).length);
        try {
          publishLobby(nextPlayers);
        } catch (connectionError) {
          setError(connectionError.message);
        }
      } else {
        if (!error) setError("The host connection was closed.");
        const connection = guestTransportRef.current;
        guestTransportRef.current = null;
        connection?.close();
        setScreen("connect");
      }
    },
    onError: (connectionError) => setError(connectionError.message || text.connectionError),
  };
  handlersRef.current = handlerSet;

  const callbacks = useMemo(() => ({
    onMessage: (...args) => handlersRef.current.onMessage(...args),
    onOpen: (...args) => handlersRef.current.onOpen(...args),
    onClose: (...args) => handlersRef.current.onClose(...args),
    onError: (...args) => handlersRef.current.onError(...args),
  }), []);

  const closeRoom = () => {
    closingRef.current = true;
    hostTransportRef.current?.close();
    guestTransportRef.current?.close();
    localConnectionsRef.current.forEach((connection) => connection.close());
    activeInviteRef.current?.close();
    hostTransportRef.current = null;
    guestTransportRef.current = null;
    localConnectionsRef.current.clear();
    activeInviteRef.current = null;
  };

  useEffect(() => () => closeRoom(), []);
  useEffect(() => {
    if (screen !== "discussion" || seconds <= 0) return undefined;
    const timer = window.setInterval(() => {
      setSeconds((current) => Math.max(0, current - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [screen, seconds]);

  const setHostState = (value) => {
    isHostRef.current = value;
    setIsHost(value);
  };

  const startOnlineHost = async () => {
    if (connecting) return;
    if (!name.trim()) {
      setError(text.enterName);
      return;
    }
    const code = createRoomCode();
    try {
      setError("");
      setConnecting(true);
      closingRef.current = false;
      setHostState(true);
      setMode("online");
      setRoomCode(code);
      pendingNameRef.current = name.trim().slice(0, 24);
      updatePlayers([{ id: "host", name: pendingNameRef.current }]);
      const connection = await connectOnlineHost(code, callbacks);
      if (closingRef.current) {
        connection.close();
        return;
      }
      hostTransportRef.current = connection;
      setScreen("lobby");
    } catch (connectionError) {
      if (closingRef.current) return;
      closeRoom();
      setHostState(false);
      setError(connectionError.message || text.connectionError);
    } finally {
      setConnecting(false);
    }
  };

  const joinOnlineRoom = async () => {
    if (connecting) return;
    const code = roomCodeInput.trim().toUpperCase();
    if (!name.trim()) {
      setError(text.enterName);
      return;
    }
    if (!/^[A-HJ-NP-Z2-9]{8}$/.test(code)) {
      setError(text.invalidRoom);
      return;
    }
    try {
      setError("");
      setConnecting(true);
      closingRef.current = false;
      setHostState(false);
      setMode("online");
      setRoomCode(code);
      pendingNameRef.current = name.trim().slice(0, 24);
      updatePlayers([]);
      setScreen("lobby");
      const connection = await connectOnlineGuest(code, callbacks);
      if (closingRef.current) {
        connection.close();
        return;
      }
      guestTransportRef.current = connection;
    } catch (connectionError) {
      if (closingRef.current) return;
      closeRoom();
      setScreen("connect");
      setError(connectionError.message || text.connectionError);
    } finally {
      setConnecting(false);
    }
  };

  const startLocalHost = () => {
    if (!name.trim()) {
      setError(text.enterName);
      return;
    }
    setError("");
    closingRef.current = false;
    setHostState(true);
    setMode("nearby");
    pendingNameRef.current = name.trim().slice(0, 24);
    updatePlayers([{ id: "host", name: pendingNameRef.current }]);
    setScreen("lobby");
  };

  const makeLocalInvite = async () => {
    if (creatingInvite) return;
    try {
      setError("");
      setCreatingInvite(true);
      const invite = await createLocalHostConnection(callbacks);
      if (closingRef.current) {
        invite.close();
        return;
      }
      activeInviteRef.current = invite;
      setAnswerAccepted(false);
      setInviteQr(invite.offer);
    } catch (connectionError) {
      setError(connectionError.message || text.connectionError);
    } finally {
      setCreatingInvite(false);
    }
  };

  const startLocalGuest = useCallback(async (rawOffer) => {
    try {
      setError("");
      closingRef.current = false;
      setHostState(false);
      setMode("nearby");
      pendingNameRef.current = name.trim().slice(0, 24);
      const connection = await createLocalGuestConnection(rawOffer, callbacks);
      if (closingRef.current) {
        connection.close();
        return;
      }
      guestTransportRef.current = connection;
      setAnswerQr(connection.answer);
      updatePlayers([]);
      setScreen("lobby");
    } catch (connectionError) {
      if (closingRef.current) return;
      setError(connectionError.message || text.scanError);
    }
  }, [callbacks, name, text.connectionError, text.enterName, text.scanError]);

  const handleQrScan = useCallback(async (value) => {
    setScanner(null);
    if (scanner === "offer") {
      await startLocalGuest(value);
      return;
    }
    if (scanner === "answer" && activeInviteRef.current) {
      const invite = activeInviteRef.current;
      setAnswerAccepted(true);
      try {
        await invite.acceptAnswer(value);
      } catch (scanError) {
        if (scanError.message === "LOCAL_CONNECTION_TIMEOUT") {
          if (activeInviteRef.current === invite) {
            invite.close();
            activeInviteRef.current = null;
            setInviteQr("");
          }
          setError(text.localConnectionTimeout);
        } else {
          setError(scanError.message || text.scanError);
        }
        setAnswerAccepted(false);
      }
    }
  }, [scanner, startLocalGuest, text.localConnectionTimeout, text.scanError]);

  const startRound = () => {
    if (roundStartedRef.current) return;
    const currentPlayers = playersRef.current;
    const count = Number(imposterCount);
    if (currentPlayers.length < 3) {
      setError(text.minimumPlayers);
      return;
    }
    if (!Number.isInteger(count) || count < 1 || count > currentPlayers.length - 2) {
      setError(text.invalidCount);
      return;
    }

    roundStartedRef.current = true;
    const words = Object.values(categories).flat();
    const secretWord = words[Math.floor(Math.random() * words.length)];
    const category = Object.keys(categories).find((key) => categories[key].includes(secretWord));
    const imposterIds = new Set(shuffled(currentPlayers.map((player) => player.id)).slice(0, count));
    const playersForRound = currentPlayers.map(({ id, name: playerName }) => ({
      id,
      name: playerName,
      imposter: imposterIds.has(id),
    }));
    roundStateRef.current = { secretWord, players: playersForRound };
    voteRecordsRef.current = {};
    setVoteCount(0);
    setHasVoted(false);
    try {
      playersForRound.forEach((player) => {
        const message = {
          type: "game-start",
          role: {
            imposter: player.imposter,
            secretWord: player.imposter ? null : secretWord,
            hint: hints[category]?.[secretWord] ?? "အနီးတဝိုက်တွင် တွေ့ရတတ်သော အရာ",
          },
        };
        if (player.id === "host") {
          setRole(message.role);
          setRevealed(false);
        } else {
          sendToPlayer(player.id, message);
        }
      });
    } catch (sendError) {
      roundStartedRef.current = false;
      setError(sendError.message || text.connectionError);
      return;
    }
    setSeconds(180);
    setScreen("role");
  };

  const changePhase = (nextPhase, nextSeconds = seconds) => {
    setScreen(nextPhase);
    setSeconds(nextSeconds);
    if (isHost) {
      try {
        sendToAll({ type: "phase", phase: nextPhase, seconds: nextSeconds });
      } catch (sendError) {
        setError(sendError.message || text.connectionError);
      }
    }
  };

  const addTime = () => {
    const next = seconds + 30;
    setSeconds(next);
    try {
      sendToAll({ type: "time-update", seconds: next });
    } catch (sendError) {
      setError(sendError.message || text.connectionError);
    }
  };

  const castVote = () => {
    if (!selectedVote || hasVoted || (isHost && voteRecordsRef.current.host)) return;
    try {
      if (isHost) {
        const next = { ...voteRecordsRef.current, host: selectedVote };
        voteRecordsRef.current = next;
        setVoteCount(Object.keys(next).length);
        sendToAll({ type: "vote-count", count: Object.keys(next).length });
        setHasVoted(true);
      } else {
        guestTransportRef.current?.send({ type: "vote", targetId: selectedVote });
        setHasVoted(true);
      }
    } catch (sendError) {
      setError(sendError.message || text.connectionError);
    }
  };

  const showResults = () => {
    const round = roundStateRef.current;
    if (!round || Object.keys(voteRecordsRef.current).length < playersRef.current.length) return;
    const totals = {};
    Object.values(voteRecordsRef.current).forEach((targetId) => {
      totals[targetId] = (totals[targetId] ?? 0) + 1;
    });
    const votedId = [...round.players]
      .sort((left, right) => (totals[right.id] ?? 0) - (totals[left.id] ?? 0))[0]?.id;
    const resultData = {
      voted: round.players.find((player) => player.id === votedId),
      imposters: round.players.filter((player) => player.imposter),
      secretWord: round.secretWord,
      won: round.players.find((player) => player.id === votedId)?.imposter ?? false,
      totals,
    };
    setResult(resultData);
    setScreen("results");
    try {
      sendToAll({ type: "results", result: resultData });
    } catch (sendError) {
      setError(sendError.message || text.connectionError);
    }
  };

  const backToLobby = () => {
    roundStartedRef.current = false;
    setRole(null);
    setResult(null);
    setHasVoted(false);
    setSelectedVote("");
    voteRecordsRef.current = {};
    setVoteCount(0);
    setScreen("lobby");
    try {
      sendToAll({ type: "reset" });
    } catch (sendError) {
      setError(sendError.message || text.connectionError);
    }
  };

  const leaveRoom = () => {
    setHostState(false);
    closeRoom();
    roundStartedRef.current = false;
    updatePlayers([]);
    setRoomCode("");
    setInviteQr("");
    setAnswerQr("");
    setMode(null);
    setScreen("choose");
    setError("");
  };

  const formatTime = (value) =>
    `${Math.floor(value / 60)}:${String(value % 60).padStart(2, "0")}`;

  const goBack = () => {
    leaveRoom();
    onBack();
  };

  return (
    <main className="app-shell multiplayer-shell">
      <header className="simple-header">
        <button onClick={screen === "choose" ? onBack : goBack} aria-label={text.back}>‹</button>
        <h1>{text.title}</h1>
        <span />
      </header>
      {error && <div className="multiplayer-error" role="alert">{error}<button onClick={() => setError("")}>×</button></div>}

      {screen === "choose" && (
        <section className="multiplayer-choice">
          <button className="multiplayer-mode card" onClick={() => { setMode("online"); setScreen("connect"); }}>
            <strong>{text.online}</strong>
            <span>{text.onlineNote}</span>
          </button>
          <button className="multiplayer-mode card" onClick={() => { setMode("nearby"); setScreen("connect"); }}>
            <strong>{text.nearby}</strong>
            <span>{text.localNote}</span>
          </button>
          <p className="multiplayer-note">{text.offlineNote}</p>
        </section>
      )}

      {screen === "connect" && (
        <section className="card multiplayer-connect">
          <label className="multiplayer-field">
            <span>{text.name}</span>
            <input maxLength={24} value={name} onChange={(event) => setName(event.target.value)} />
          </label>
          {mode === "online" ? (
            <>
              <button className="primary-button" disabled={connecting} onClick={startOnlineHost}>{text.create}</button>
              <label className="multiplayer-field">
                <span>{text.roomCode}</span>
                <input maxLength={8} autoCapitalize="characters" value={roomCodeInput} onChange={(event) => setRoomCodeInput(event.target.value.toUpperCase())} />
              </label>
              <button className="secondary-button" disabled={connecting} onClick={joinOnlineRoom}>{text.join}</button>
            </>
          ) : (
            <>
              <button className="primary-button" onClick={startLocalHost}>{text.createNearby}</button>
              <button className="secondary-button" onClick={() => {
                if (!name.trim()) setError(text.enterName);
                else setScanner("offer");
              }}>{text.scanInvite}</button>
              <p className="multiplayer-note">{text.localNote}</p>
            </>
          )}
        </section>
      )}

      {screen === "lobby" && (
        <>
          <section className="card multiplayer-lobby">
            <div className="section-title"><h2>{text.lobby}</h2><span>{players.length}/20 {text.connected}</span></div>
            {isHost && mode === "online" && <div className="room-code">{roomCode}</div>}
            <p className="multiplayer-note">{text.maxPlayers}</p>
            <div className="multiplayer-player-list">
              {players.map((player, index) => (
                <div className="player-row" key={player.id}>
                  <div className="avatar">{index + 1}</div>
                  <strong>{player.name}</strong>
                  {index === 0 && <span className="host-label">{text.host}</span>}
                </div>
              ))}
            </div>
            {isHost ? (
              <>
                <label className="multiplayer-field">
                  <span>{text.imposters}</span>
                  <input type="number" min="1" max={Math.max(1, players.length - 2)} step="1" value={imposterCount} onChange={(event) => setImposterCount(event.target.value)} />
                </label>
                {mode === "nearby" && (
                  <div className="local-invite">
                    {inviteQr ? (
                      <>
                        <div className="qr-card"><QRCodeSVG value={inviteQr} size={340} title={text.scanTitle} /></div>
                        <button className="secondary-button" disabled={answerAccepted} onClick={() => setScanner("answer")}>{text.scanAnswer}</button>
                        {answerAccepted && <p className="multiplayer-note" role="status">{text.connectingGuest}</p>}
                      </>
                    ) : (
                      <button className="secondary-button" disabled={creatingInvite} onClick={makeLocalInvite}>{text.makeInvite}</button>
                    )}
                  </div>
                )}
                <button className="primary-button" disabled={players.length < 3} onClick={startRound}>{text.start}</button>
              </>
            ) : (
              <>
                {answerQr && <div className="qr-card"><QRCodeSVG value={answerQr} size={340} title={text.scanTitle} /></div>}
                <p className="multiplayer-note">{guestTransportRef.current ? text.waiting : text.waitingConnection}</p>
              </>
            )}
            <button className="secondary-button room-leave-button" onClick={leaveRoom}>{text.close}</button>
          </section>
        </>
      )}

      {screen === "role" && role && (
        <section className="centered multiplayer-game">
          <p className="eyebrow">{text.title}</p>
          <button className={revealed ? "secret-card revealed" : "secret-card"} onClick={() => setRevealed(true)}>
            {revealed ? role.imposter ? <><p>{text.youAre}</p><strong className="imposter-text">{text.imposter}</strong><span>{text.unknownWord}</span><small className="hint-text">{role.hint}</small></> : <><p>{text.secretWord}</p><strong>{role.secretWord}</strong></> : <strong>{text.reveal}</strong>}
          </button>
          {isHost ? <button className="primary-button" disabled={!revealed} onClick={() => changePhase("discussion", 180)}>{text.ready}</button> : <p className="multiplayer-note">{text.waiting}</p>}
        </section>
      )}

      {screen === "discussion" && (
        <section className="centered multiplayer-game">
          <h1 className="screen-title">{text.discussion}</h1>
          <div className="timer"><strong>{formatTime(seconds)}</strong></div>
          {isHost ? (
            <div className="multiplayer-actions">
              <button className="secondary-button" onClick={addTime}>{text.addTime}</button>
              <button className="primary-button" onClick={() => changePhase("voting", 0)}>{text.openVoting}</button>
            </div>
          ) : <p className="multiplayer-note">{text.waiting}</p>}
        </section>
      )}

      {screen === "voting" && (
        <section className="multiplayer-voting">
          <h1 className="screen-title">{text.voting}</h1>
          <p className="multiplayer-note">{voteCount}/{players.length} {text.votes}</p>
          <div className="multiplayer-player-list">
            {players.map((player) => (
              <button key={player.id} disabled={hasVoted} className={selectedVote === player.id ? "vote-choice selected" : "vote-choice"} onClick={() => setSelectedVote(player.id)}>
                <span className="avatar">{player.name.charAt(0)}</span><strong>{player.name}</strong>{selectedVote === player.id && <span>{text.select}</span>}
              </button>
            ))}
          </div>
          <button className="primary-button" disabled={!selectedVote || hasVoted} onClick={castVote}>{hasVoted ? text.waitingVotes : text.submitVote}</button>
          {isHost && <button className="secondary-button" disabled={voteCount < players.length} onClick={showResults}>{text.showResults}</button>}
        </section>
      )}

      {screen === "results" && result && (
        <section className="centered multiplayer-game">
          <h1 className="screen-title">{text.result}</h1>
          <div className={result.won ? "result-badge win" : "result-badge"}>{result.won ? "!" : "×"}</div>
          <p className="result-copy">{result.voted?.name} — {text.revealResult}</p>
          <div className="answer-card">
            <span>{text.impostersWere}</span>
            <strong>{result.imposters.map((player) => player.name).join(", ")}</strong>
            <small>{text.word}: {result.secretWord}</small>
          </div>
          {isHost && <button className="primary-button" onClick={backToLobby}>{text.playAgain}</button>}
        </section>
      )}

      {scanner && <QrScanner onScan={handleQrScan} onCancel={() => setScanner(null)} copy={text} />}
    </main>
  );
}
