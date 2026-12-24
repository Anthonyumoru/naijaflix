import React, { useState, useEffect, useRef, useMemo } from 'react';
import R2Uploader from './components/R2Uploader';
import CastButton from './components/CastButton';
import Settings from './components/Settings';
import axios from 'axios';
import Help from './components/Help';
import { downloadVideo, isVideoCached, deleteCachedVideo } from "./offline-video";

const API_URL = import.meta.env.VITE_API_URL || "https://moviebox-backend.umoruanthony345.workers.dev";
const TIPS_API = "https://naijaflix-tips.umoruanthony345.workers.dev";
const STREAM_URL = "https://moviebox-stream.umoruanthony345.workers.dev/video?url=";
const AUTH_API = "https://auth.naijaflix.site";
const LIVE_API = "https://live.naijaflix.site";
const PRIVACY_URL = "https://privacy.naijaflix.site";
const FORGOT_PASSWORD_API = "https://forget-password.umoruanthony345.workers.dev";
const RESET_PASSWORD_API = "https://reset-password.umoruanthony345.workers.dev";
const BULK_EMAIL_API = "https://naijaflix-bulk-email.umoruanthony345.workers.dev";
const WHIP_URL = "https://customer-pg1x47f0xvj6x2nq.cloudflarestream.com/51534f84262cf67b632d98eef6f59156k991c73f531564f40e85c1eac9349b3bf/webRTC/publish";
const WHEP_URL = "https://customer-pg1x47f0xvj6x2nq.cloudflarestream.com/991c73f531564f40e85c1eac9349b3bf/webRTC/play";
const CHAT_WS = "wss://live.chat.naijaflix.site";
const STREAM_KEY = "f382843e655c02886057a24ad720ed15k9bb932801d0107012c9386c8a462b6a7";

const getToken = () => localStorage.getItem("naijaflix_token");

class ErrorBoundary extends React.Component {
  state = { hasError: false };
  static getDerivedStateFromError() { return { hasError: true }; }
  componentDidCatch(error, info) { console.error("App error:", error, info); }
  render() {
    return this.state.hasError
      ? <div style={{ padding: 40, textAlign: 'center' }}><h2>Something went wrong.</h2><button onClick={() => window.location.reload()}>Reload</button></div>
      : this.props.children;
  }
}

const VerifiedBadge = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ flexShrink: "0", display: "inline-block", verticalAlign: "middle" }}>
    <path d="M22.5 12.5c0-1.58-.875-2.95-2.148-3.6.154-.435.238-.905.238-1.4 0-2.21-1.71-3.998-3.818-3.998-.47 0-.92.084-1.336.25C14.818 2.415 13.51 1.5 12 1.5s-2.816.917-3.437 2.25c-.415-.165-.866-.25-1.336-.25-2.11 0-3.818 1.79-3.818 4 0 .494.083.964.237 1.4-1.272.65-2.147 2.018-2.147 3.6 0 1.495.782 2.798 1.942 3.486-.02.17-.032.34-.032.514 0 2.21 1.71 3.998 3.818 3.998.47 0 .92-.086 1.335-.25.62 1.334 1.926 2.25 3.437 2.25 1.512 0 2.818-.916 3.437-2.25.415.163.865.248 1.336.248 2.11 0 3.818-1.787 3.818-3.998 0-.174-.012-.344-.033-.514 1.16-.688 1.943-1.99 1.943-3.484zm-6.616-3.334l-4.334 6.5c-.145.217-.382.334-.625.334-.143 0-.288-.04-.416-.126l-.115-.094-2.415-2.415c-.293-.293-.293-.768 0-1.06s.768-.294 1.06 0l1.77 1.767 3.825-5.74c.23-.345.696-.436 1.04-.207.346.23.44.696.21 1.04z" fill="#1DA1F2"/>
  </svg>
);

const getPrivateRoom = (userA, userB) => "private_" + [userA, userB].sort().join("_");

function App() {
  const [movies, setMovies] = useState([]);
  const [requests, setRequests] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [mood, setMood] = useState("");
  const [dark, setDark] = useState(localStorage.getItem("theme") === "dark");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [showRequests, setShowRequests] = useState(false);
  const [reqTitle, setReqTitle] = useState("");
  const [reqCategory, setReqCategory] = useState("Nollywood");
  const [reqDesc, setReqDesc] = useState("");
  const [continueWatching, setContinueWatching] = useState([]);
  const [trendingMovies, setTrendingMovies] = useState([]);

  const [user, setUser] = useState(null);
  const [showAuth, setShowAuth] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const [authUsername, setAuthUsername] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [profilePic, setProfilePic] = useState("");

  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotMessage, setForgotMessage] = useState("");
  const [forgotError, setForgotError] = useState("");
  const [showResetPassword, setShowResetPassword] = useState(false);

  const [adminKey, setAdminKey] = useState(localStorage.getItem("adminKey") || "");
  const [showAdminSetup, setShowAdminSetup] = useState(false);
  const [adminKeyInput, setAdminKeyInput] = useState("");

  const [likedMovies, setLikedMovies] = useState(JSON.parse(localStorage.getItem("likedMovies") || "[]"));
  const [showComments, setShowComments] = useState(null);
  const [commentText, setCommentText] = useState("");
  const [allComments, setAllComments] = useState({});
  const [likeCounts, setLikeCounts] = useState({});

  const [selectedMovie, setSelectedMovie] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [appSettings, setAppSettings] = useState(JSON.parse(localStorage.getItem("appSettings") || '{"notifications":false,"pidgin":false,"familyMode":false,"bgDownload":true,"miniplayer":true}'));

  const [showTip, setShowTip] = useState(false);
  const [tipAmount, setTipAmount] = useState(500);
  const [tipLoading, setTipLoading] = useState(false);
  const [showCreatorDashboard, setShowCreatorDashboard] = useState(false);
  const [creatorDashboard, setCreatorDashboard] = useState(null);
  const [creatorId, setCreatorId] = useState("");
  const [showCreatorSignup, setShowCreatorSignup] = useState(false);
  const [creatorName, setCreatorName] = useState("");
  const [creatorEmail, setCreatorEmail] = useState("");
  const [creatorAccountNumber, setCreatorAccountNumber] = useState("");
  const [creatorBankCode, setCreatorBankCode] = useState("");
  const [banks, setBanks] = useState([]);
  const [verifiedCreators, setVerifiedCreators] = useState({});
  const [showProfile, setShowProfile] = useState(false);
  const [viewedUser, setViewedUser] = useState(null);
  const [verifiedCreators, setVerifiedCreators] = useState({});
  const [verifiedUsernames, setVerifiedUsernames] = useState({});
  
  const [registerLoading, setRegisterLoading] = useState(false);
  const [payoutLoading, setPayoutLoading] = useState(false);
  const [approveLoading, setApproveLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const [showLive, setShowLive] = useState(false);
  const [isLive, setIsLive] = useState(false);
  const [showGoLive, setShowGoLive] = useState(false);
  const [endingLive, setEndingLive] = useState(false);

  const [streamingMode, setStreamingMode] = useState("webcam");
  const [whipStreaming, setWhipStreaming] = useState(false);
  const [whepPlaying, setWhepPlaying] = useState(false);
  const [webcamStatus, setWebcamStatus] = useState("");
  const [webcamReady, setWebcamReady] = useState(false);
  const broadcastPcRef = useRef(null);
  const playbackPcRef = useRef(null);
  const webcamStreamRef = useRef(null);
  const webcamVideoRef = useRef(null);
  const broadcastSessionRef = useRef(null);
  const playbackSessionRef = useRef(null);
  const lastSaveRef = useRef(0);

  const [showChat, setShowChat] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [onlineCount, setOnlineCount] = useState(0);
  const [chatConnected, setChatConnected] = useState(false);
  const chatWsRef = useRef(null);
  const reconnectTimerRef = useRef(null);
  const reconnectAttemptsRef = useRef(0);
  const shouldReconnectRef = useRef(true);
  const chatMessagesRef = useRef(null);
  const heartbeatRef = useRef(null);
  const lastReceivedRef = useRef(Date.now());

  // PRIVATE 1-ON-1 CHAT STATE
  const [showPrivateChat, setShowPrivateChat] = useState(false);
  const [privateChatUser, setPrivateChatUser] = useState(null);
  const [privateMessages, setPrivateMessages] = useState([]);
  const [privateInput, setPrivateInput] = useState("");
  const [privateConnected, setPrivateConnected] = useState(false);
  const privateWsRef = useRef(null);
  const privateMessagesRef = useRef(null);
  const privateHeartbeatRef = useRef(null);
  const privateLastReceivedRef = useRef(Date.now());
  const privateReconnectTimerRef = useRef(null);
  const privateShouldReconnectRef = useRef(false);
  const privateReconnectAttemptsRef = useRef(0);

  // BLOCK / COPY STATE
  const [blockedUsers, setBlockedUsers] = useState([]);
  const [showBlockConfirm, setShowBlockConfirm] = useState(false);
  const [copiedMsgId, setCopiedMsgId] = useState(null);

  // VOICENOTE STATE
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [voiceNoteSending, setVoiceNoteSending] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordingStreamRef = useRef(null);
  const recordingTimerRef = useRef(null);
  const playingVoiceId = useRef(null);
  const [playingId, setPlayingId] = useState(null);

  const categories = ["All", "Nollywood", "Church Program", "Comedy", "Music Video", "Shorts", "Drama", "Action", "coming soon"];
  const moods = [
    { emoji: "😂", label: "Laugh", cats: ["Comedy"] },
    { emoji: "🙏", label: "Spiritual", cats: ["Church Program"] },
    { emoji: "😢", label: "Emotional", cats: ["Drama"] },
    { emoji: "🎤", label: "Vibes", cats: ["Music Video"] },
    { emoji: "🔥", label: "Thrill", cats: ["Action", "Drama"] },
    { emoji: "📱", label: "Quick", cats: ["Shorts"] },
  ];
  
  const isVerifiedUser = (username) => {
    if (!username) return false;
    if (verifiedUsernames[username]) return true;
    const u = String(username).toLowerCase();
    return Object.values(verifiedCreators).some(n => n && String(n).toLowerCase() === u);
  };

  useEffect(() => {
    const token = getToken();
    if (!token) return;
    fetch(`${AUTH_API}/me`, { headers: { "Authorization": `Bearer ${token}` } })
      .then(res => {
        if (res.status === 401) { localStorage.removeItem("naijaflix_token"); setUser(null); setProfilePic(""); setCreatorId(""); return null; }
        return res.json();
      })
      .then(data => { if (data && data.user) { setUser(data.user); if (data.user.profilePic) setProfilePic(data.user.profilePic); if (data.user.creatorId) setCreatorId(data.user.creatorId); } })
      .catch(err => console.error("Auth check error:", err));
  }, []);

  useEffect(() => {
    if (dark) { document.documentElement.classList.add("dark"); localStorage.setItem("theme", "dark"); }
    else { document.documentElement.classList.remove("dark"); localStorage.setItem("theme", "light"); }
  }, [dark]);

  useEffect(() => { setContinueWatching(JSON.parse(localStorage.getItem("continueWatching") || "[]")); }, []);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === "likedMovies") setLikedMovies(JSON.parse(e.newValue || "[]"));
      else if (e.key === "continueWatching") setContinueWatching(JSON.parse(e.newValue || "[]"));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => { if (creatorId && !creatorDashboard) fetchDashboard(creatorId); }, [creatorId]);

  useEffect(() => {
    if (!showLive) return;
    const checkLive = async () => { try { const res = await fetch(`${LIVE_API}/api/live-status`); const data = await res.json(); setIsLive(data.live); } catch {} };
    checkLive();
    const interval = setInterval(checkLive, 15000);
    return () => clearInterval(interval);
  }, [showLive]);

  useEffect(() => { if (!showLive) { cleanupWebcam(); stopWhepPlayback(); } }, [showLive]);

  useEffect(() => { if (chatMessagesRef.current) chatMessagesRef.current.scrollTop = chatMessagesRef.current.scrollHeight; }, [chatMessages]);

  useEffect(() => { if (privateMessagesRef.current) privateMessagesRef.current.scrollTop = privateMessagesRef.current.scrollHeight; }, [privateMessages]);

  useEffect(() => {
    return () => {
      shouldReconnectRef.current = false;
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      if (heartbeatRef.current) clearInterval(heartbeatRef.current);
      if (chatWsRef.current) { try { chatWsRef.current.close(); } catch (e) {} chatWsRef.current = null; }
      disconnectPrivateChat();
      cleanupRecording();
    };
  }, []);

  useEffect(() => {
    if (!document.querySelector('script[src*="adsbygoogle"]')) {
      const script = document.createElement("script");
      script.async = true;
      script.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9990443784312840";
      script.crossOrigin = "anonymous";
      document.head.appendChild(script);
    }
  }, []);

  useEffect(() => {
    if (selectedMovie) { requestAnimationFrame(() => { const ins = document.querySelector('ins.adsbygoogle'); if (ins) { try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {} } }); }
  }, [selectedMovie]);

  // Monetag — load the SDK once, when a video is opened
  useEffect(() => {
    if (!selectedMovie) return;
    if (document.querySelector('script[src*="nap5k.com/tag.min.js"]')) return;
    const s = document.createElement("script");
    s.dataset.zone = "12302825";
    s.src = "https://nap5k.com/tag.min.js";
    s.async = true;
    document.body.appendChild(s);
  }, [selectedMovie]);

  useEffect(() => { if (webcamVideoRef.current && webcamStreamRef.current) webcamVideoRef.current.srcObject = webcamStreamRef.current; }, [webcamReady]);

  const cleanupWebcam = () => {
    if (broadcastSessionRef.current) { try { fetch(broadcastSessionRef.current, { method: "DELETE" }); } catch(e) {} broadcastSessionRef.current = null; }
    if (broadcastPcRef.current) { broadcastPcRef.current.close(); broadcastPcRef.current = null; }
    if (webcamStreamRef.current) { webcamStreamRef.current.getTracks().forEach(t => t.stop()); webcamStreamRef.current = null; }
    setWhipStreaming(false); setWebcamReady(false); setWebcamStatus("");
  };

  const negotiate = async (pc, url) => {
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    await new Promise(resolve => {
      if (pc.iceGatheringState === 'complete') { resolve(); return; }
      const handler = () => { if (pc.iceGatheringState === 'complete') { pc.removeEventListener('icegatheringstatechange', handler); resolve(); } };
      pc.addEventListener('icegatheringstatechange', handler);
      setTimeout(() => { pc.removeEventListener('icegatheringstatechange', handler); resolve(); }, 3000);
    });
    const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/sdp" }, body: pc.localDescription.sdp });
    if (!response.ok) { const errText = await response.text().catch(() => ''); throw new Error('WHIP/WHEP request failed: ' + response.status + ' ' + errText); }
    const answer = await response.text();
    await pc.setRemoteDescription({ type: "answer", sdp: answer });
    const location = response.headers.get("Location");
    if (location) return new URL(location, url).toString();
    return null;
  };

  const startWebcam = async () => {
    try { webcamStreamRef.current = await navigator.mediaDevices.getUserMedia({ video: true, audio: true }); setWebcamReady(true); setWebcamStatus("✅ Camera connected! Click Start Streaming to go live."); }
    catch (err) { setWebcamStatus("❌ Camera access denied: " + err.message); }
  };

  const startWhipStreaming = async () => {
    if (!webcamStreamRef.current) return;
    try {
      setWebcamStatus("🔄 Connecting to Cloudflare Stream via WHIP...");
      broadcastPcRef.current = new RTCPeerConnection();
      webcamStreamRef.current.getTracks().forEach(track => { broadcastPcRef.current.addTransceiver(track, { direction: "sendonly" }); });
      broadcastSessionRef.current = await negotiate(broadcastPcRef.current, WHIP_URL);
      try { await fetch(`${LIVE_API}/api/go-live`, { method: "POST" }); } catch(e) {}
      setWhipStreaming(true); setIsLive(true); setWebcamStatus("🔴 LIVE! Viewers can now watch.");
    } catch (err) { setWebcamStatus("❌ Failed to start: " + err.message); console.error('WHIP error:', err); }
  };

  const stopWhipStreaming = async () => {
    if (broadcastSessionRef.current) { try { await fetch(broadcastSessionRef.current, { method: "DELETE" }); } catch(e) {} broadcastSessionRef.current = null; }
    if (broadcastPcRef.current) { broadcastPcRef.current.close(); broadcastPcRef.current = null; }
    if (webcamStreamRef.current) { webcamStreamRef.current.getTracks().forEach(t => t.stop()); webcamStreamRef.current = null; }
    try { await fetch(`${LIVE_API}/api/end-live`, { method: "POST" }); } catch(e) {}
    setWhipStreaming(false); setWebcamReady(false); setIsLive(false); setWebcamStatus("⬛ Stream ended.");
  };

  const startWhepPlayback = async () => {
    try {
      playbackPcRef.current = new RTCPeerConnection();
      playbackPcRef.current.addTransceiver("video", { direction: "recvonly" });
      playbackPcRef.current.addTransceiver("audio", { direction: "recvonly" });
      const stream = new MediaStream();
      const videoEl = document.getElementById('whepPlayer');
      if (videoEl) { videoEl.srcObject = stream; playbackPcRef.current.ontrack = (event) => stream.addTrack(event.track); }
      playbackSessionRef.current = await negotiate(playbackPcRef.current, WHEP_URL);
      setWhepPlaying(true);
    } catch (err) { console.error('WHEP error:', err); }
  };

  const stopWhepPlayback = async () => {
    if (playbackSessionRef.current) { try { await fetch(playbackSessionRef.current, { method: "DELETE" }); } catch(e) {} playbackSessionRef.current = null; }
    if (playbackPcRef.current) { playbackPcRef.current.close(); playbackPcRef.current = null; }
    setWhepPlaying(false);
  };

  const closeLive = async () => { cleanupWebcam(); await stopWhepPlayback(); setShowLive(false); setShowGoLive(false); };

  // CHAT FUNCTIONS
  const connectChat = () => {
    if (chatWsRef.current && chatWsRef.current.readyState === WebSocket.OPEN) return;
    shouldReconnectRef.current = true; reconnectAttemptsRef.current = 0; doConnect();
  };

  const doConnect = () => {
    if (!shouldReconnectRef.current) return;
    if (chatWsRef.current) { try { chatWsRef.current.close(); } catch (e) {} chatWsRef.current = null; }
    if (heartbeatRef.current) { clearInterval(heartbeatRef.current); heartbeatRef.current = null; }
    const ws = new WebSocket(`${CHAT_WS}?room=global`);
    chatWsRef.current = ws;
    ws.onopen = () => {
      reconnectAttemptsRef.current = 0; setChatConnected(true); lastReceivedRef.current = Date.now();
      heartbeatRef.current = setInterval(() => {
        if (chatWsRef.current && chatWsRef.current.readyState === WebSocket.OPEN) {
          if (Date.now() - lastReceivedRef.current > 60000) { try { chatWsRef.current.close(); } catch (e) {} return; }
          try { chatWsRef.current.send(JSON.stringify({ type: "ping" })); } catch (e) {}
        }
      }, 25000);
    };
    ws.onmessage = (event) => {
      lastReceivedRef.current = Date.now();
      if (event.data instanceof Blob) { const reader = new FileReader(); reader.onload = () => {}; reader.readAsDataURL(event.data); return; }
      try {
        const data = JSON.parse(event.data);
        if (data.type === "history") setChatMessages(data.messages);
        else if (data.type === "message" || data.type === "voice") setChatMessages((prev) => { if (data.message && data.message.id && prev.some(m => m.id === data.message.id)) return prev; return [...prev, data.message]; });
        else if (data.type === "count") setOnlineCount(data.count);
        else if (data.type === "delete") setChatMessages((prev) => prev.filter((m) => m.id !== data.messageId));
      } catch (e) {}
    };
    ws.onclose = () => {
      chatWsRef.current = null; setChatConnected(false);
      if (heartbeatRef.current) { clearInterval(heartbeatRef.current); heartbeatRef.current = null; }
      if (shouldReconnectRef.current && reconnectAttemptsRef.current < 10) {
        const delay = Math.min(1000 * Math.pow(2, reconnectAttemptsRef.current), 30000);
        reconnectAttemptsRef.current++;
        reconnectTimerRef.current = setTimeout(doConnect, delay);
      }
    };
    ws.onerror = () => { setChatConnected(false); };
  };

  const disconnectChat = () => {
    shouldReconnectRef.current = false;
    if (reconnectTimerRef.current) { clearTimeout(reconnectTimerRef.current); reconnectTimerRef.current = null; }
    if (heartbeatRef.current) { clearInterval(heartbeatRef.current); heartbeatRef.current = null; }
    if (chatWsRef.current) { chatWsRef.current.close(); chatWsRef.current = null; }
    setChatMessages([]); setOnlineCount(0); setChatConnected(false); cleanupRecording();
  };

  const sendChatMessage = () => {
    if (!chatInput.trim()) return;
    if (!user) return alert("Please login to chat");
    if (!chatWsRef.current || chatWsRef.current.readyState !== WebSocket.OPEN) {
      if (chatWsRef.current && chatWsRef.current.readyState === WebSocket.CONNECTING) alert("⏳ Still connecting... please wait a moment.");
      else { alert("⚠️ Chat disconnected. Reconnecting..."); connectChat(); }
      return;
    }
    chatWsRef.current.send(JSON.stringify({ type: "message", username: user.username, text: chatInput.trim(), avatar: profilePic || "" }));
    setChatInput("");
  };

  const deleteChatMessage = (msgId) => {
    if (!msgId) return;
    if (!user) return alert("Please login to delete messages");
    if (!chatWsRef.current || chatWsRef.current.readyState !== WebSocket.OPEN) { alert("⚠️ Chat not connected."); return; }
    chatWsRef.current.send(JSON.stringify({ type: "delete", messageId: msgId, username: user.username, isAdmin: !!adminKey }));
    setChatMessages((prev) => prev.filter((m) => m.id !== msgId));
  };

  // VIEW USER PROFILE (tap an avatar in chat)
  const viewUserProfile = (username, avatar) => {
    if (!username) return;
    if (user && username === user.username) { setShowProfile(true); return; }
    setViewedUser({ username, avatar: avatar || "" });
  };

  // PRIVATE 1-ON-1 CHAT FUNCTIONS
  const openPrivateChat = async (targetUser) => {
    if (!user) return alert("Please login to start a private chat");
    if (!targetUser || !targetUser.username) return;
    if (targetUser.username === user.username) return;

    // Check block status before opening
    const blockStatus = await checkBlockStatus(targetUser.username);
    if (blockStatus.anyBlocked) {
      if (blockStatus.aBlockedB) {
        alert(`🚫 You blocked @${targetUser.username}. Unblock them first to chat.`);
      } else {
        alert(`🚫 @${targetUser.username} has blocked you.`);
      }
      return;
    }

    setPrivateChatUser(targetUser);
    setPrivateMessages([]);
    setPrivateInput("");
    setShowPrivateChat(true);
    connectPrivateChat();
  };

  const connectPrivateChat = () => {
    if (!user || !privateChatUser) return;
    const room = getPrivateRoom(user.username, privateChatUser.username);
    if (privateWsRef.current) { try { privateWsRef.current.close(); } catch (e) {} privateWsRef.current = null; }
    if (privateHeartbeatRef.current) { clearInterval(privateHeartbeatRef.current); privateHeartbeatRef.current = null; }
    privateShouldReconnectRef.current = true; privateReconnectAttemptsRef.current = 0; doConnectPrivate(room);
  };

  const doConnectPrivate = (room) => {
    if (!privateShouldReconnectRef.current) return;
    if (privateWsRef.current) { try { privateWsRef.current.close(); } catch (e) {} privateWsRef.current = null; }
    if (privateHeartbeatRef.current) { clearInterval(privateHeartbeatRef.current); privateHeartbeatRef.current = null; }
    const ws = new WebSocket(`${CHAT_WS}?room=${encodeURIComponent(room)}&user=${encodeURIComponent(user.username)}`);
    privateWsRef.current = ws;
    ws.onopen = () => {
      privateReconnectAttemptsRef.current = 0;
      setPrivateConnected(true);
      privateLastReceivedRef.current = Date.now();
      try {
        ws.send(JSON.stringify({ type: "private_join", username: user.username, avatar: profilePic || "", targetUser: privateChatUser.username }));
        ws.send(JSON.stringify({ type: "get_blocked", username: user.username }));
      } catch (e) {}
      privateHeartbeatRef.current = setInterval(() => {
        if (privateWsRef.current && privateWsRef.current.readyState === WebSocket.OPEN) {
          if (Date.now() - privateLastReceivedRef.current > 60000) { try { privateWsRef.current.close(); } catch (e) {} return; }
          try { privateWsRef.current.send(JSON.stringify({ type: "ping" })); } catch (e) {}
        }
      }, 25000);
    };
    ws.onmessage = (event) => {
      privateLastReceivedRef.current = Date.now();
      try {
        const data = JSON.parse(event.data);
        if (data.type === "history") setPrivateMessages(data.messages || []);
        else if (data.type === "message" || data.type === "private_message" || data.type === "voice" || data.type === "private_voice")
          setPrivateMessages((prev) => { if (data.message && data.message.id && prev.some(m => m.id === data.message.id)) return prev; return [...prev, data.message]; });
        else if (data.type === "delete") setPrivateMessages((prev) => prev.filter((m) => m.id !== data.messageId));
        else if (data.type === "blocked_list") setBlockedUsers(data.blocked || []);
        else if (data.type === "block_success") setBlockedUsers(prev => [...prev, data.blockedUser]);
        else if (data.type === "unblock_success") setBlockedUsers(prev => prev.filter(u => u !== data.blockedUser));
        else if (data.type === "blocked") {
          alert(data.message || "You cannot chat with this user.");
          closePrivateChat();
        }
        else if (data.type === "error") {
          alert("⚠️ " + data.message);
        }
      } catch (e) {}
    };
    ws.onclose = () => {
      privateWsRef.current = null;
      setPrivateConnected(false);
      if (privateHeartbeatRef.current) { clearInterval(privateHeartbeatRef.current); privateHeartbeatRef.current = null; }
      if (privateShouldReconnectRef.current && privateReconnectAttemptsRef.current < 10) {
        const delay = Math.min(1000 * Math.pow(2, privateReconnectAttemptsRef.current), 30000);
        privateReconnectAttemptsRef.current++;
        privateReconnectTimerRef.current = setTimeout(() => doConnectPrivate(room), delay);
      }
    };
    ws.onerror = () => { setPrivateConnected(false); };
  };
  const sendPrivateMessage = () => {
    if (!privateInput.trim()) return;
    if (!user || !privateChatUser) return;
    if (!privateWsRef.current || privateWsRef.current.readyState !== WebSocket.OPEN) {
      if (privateWsRef.current && privateWsRef.current.readyState === WebSocket.CONNECTING) alert("⏳ Still connecting...");
      else { alert("⚠️ Private chat disconnected. Reconnecting..."); connectPrivateChat(); }
      return;
    }
    privateWsRef.current.send(JSON.stringify({ type: "private_message", username: user.username, text: privateInput.trim(), avatar: profilePic || "", targetUser: privateChatUser.username }));
    setPrivateInput("");
  };

  const sendPrivateVoiceNote = async () => {
    if (!user) return alert("Please login to send voice notes");
    if (!privateWsRef.current || privateWsRef.current.readyState !== WebSocket.OPEN) { alert("⚠️ Private chat not connected."); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks = [];
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus") ? "audio/webm;codecs=opus" : MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "";
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      let duration = 0;
      const timer = setInterval(() => { duration++; if (duration >= 60 && recorder.state === "recording") recorder.stop(); }, 1000);
      recorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunks.push(e.data); };
      recorder.onstop = () => {
        clearInterval(timer); stream.getTracks().forEach(t => t.stop());
        const blob = new Blob(chunks, { type: mimeType || "audio/webm" });
        if (blob.size > 1.5 * 1024 * 1024) { alert("❌ Voice note too long (max ~1.5MB)."); return; }
        const reader = new FileReader();
        reader.onloadend = () => {
          if (privateWsRef.current && privateWsRef.current.readyState === WebSocket.OPEN)
            privateWsRef.current.send(JSON.stringify({ type: "private_voice", username: user.username, avatar: profilePic || "", audio: reader.result, duration, mimeType: mimeType || "audio/webm", targetUser: privateChatUser.username }));
          else alert("⚠️ Disconnected. Voice note not sent.");
        };
        reader.readAsDataURL(blob);
      };
      recorder.start();
    } catch (err) { alert("❌ Mic access denied: " + err.message); }
  };

  // SEND AUDIO FILE (mp3, wav, ogg, m4a, etc.) IN PRIVATE CHAT
  const sendPrivateAudioFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!user) return alert("Please login to send audio files");
    if (!privateWsRef.current || privateWsRef.current.readyState !== WebSocket.OPEN) { alert("⚠️ Private chat not connected."); e.target.value = ""; return; }
    if (!file.type.startsWith("audio/")) { alert("❌ Please select an audio file (MP3, WAV, OGG, M4A, etc.)"); e.target.value = ""; return; }
    if (file.size > 5 * 1024 * 1024) { alert("❌ Audio file too large (max 5MB)."); e.target.value = ""; return; }
    const fileName = file.name.length > 30 ? file.name.substring(0, 27) + "..." : file.name;
    const reader = new FileReader();
    reader.onloadend = () => {
      if (privateWsRef.current && privateWsRef.current.readyState === WebSocket.OPEN) {
        privateWsRef.current.send(JSON.stringify({
          type: "private_voice",
          username: user.username,
          avatar: profilePic || "",
          audio: reader.result,
          duration: 0,
          mimeType: file.type || "audio/mpeg",
          fileName: fileName,
          isFile: true,
          targetUser: privateChatUser.username
        }));
      } else { alert("⚠️ Disconnected. Audio file not sent."); }
    };
    reader.onerror = () => { alert("❌ Failed to read audio file."); };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const disconnectPrivateChat = () => {
    privateShouldReconnectRef.current = false;
    if (privateReconnectTimerRef.current) { clearTimeout(privateReconnectTimerRef.current); privateReconnectTimerRef.current = null; }
    if (privateHeartbeatRef.current) { clearInterval(privateHeartbeatRef.current); privateHeartbeatRef.current = null; }
    if (privateWsRef.current) { try { privateWsRef.current.close(); } catch (e) {} privateWsRef.current = null; }
    setPrivateConnected(false);
  };

  const closePrivateChat = () => { disconnectPrivateChat(); setShowPrivateChat(false); setPrivateChatUser(null); setPrivateMessages([]); setPrivateInput(""); setShowBlockConfirm(false); };

  // BLOCK USER
  const blockUser = () => {
    if (!user || !privateChatUser) return;
    if (!privateWsRef.current || privateWsRef.current.readyState !== WebSocket.OPEN) return;
    privateWsRef.current.send(JSON.stringify({
      type: "block",
      username: user.username,
      blockedUser: privateChatUser.username
    }));
    setBlockedUsers(prev => [...prev, privateChatUser.username.toLowerCase()]);
    setShowBlockConfirm(false);
    alert(`🚫 Blocked @${privateChatUser.username}`);
    closePrivateChat();
  };

  // UNBLOCK USER
  const unblockUser = (targetUsername) => {
    if (!user || !privateWsRef.current || privateWsRef.current.readyState !== WebSocket.OPEN) return;
    privateWsRef.current.send(JSON.stringify({
      type: "unblock",
      username: user.username,
      blockedUser: targetUsername
    }));
    setBlockedUsers(prev => prev.filter(u => u !== targetUsername.toLowerCase()));
    alert(`✅ Unblocked @${targetUsername}`);
  };

  // CHECK BLOCK STATUS before opening private chat
  const checkBlockStatus = async (targetUsername) => {
    if (!user) return { anyBlocked: false };
    try {
      const res = await fetch(`${CHAT_WS.replace('wss', 'https')}/block-status?a=${encodeURIComponent(user.username)}&b=${encodeURIComponent(targetUsername)}`);
      const data = await res.json();
      return data;
    } catch { return { anyBlocked: false }; }
  };

  // COPY MESSAGE
  const copyMessage = async (msg) => {
    const text = msg.text || (msg.isFile ? `📎 ${msg.fileName || 'Audio file'}` : '');
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMsgId(msg.id);
      setTimeout(() => setCopiedMsgId(null), 2000);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopiedMsgId(msg.id);
      setTimeout(() => setCopiedMsgId(null), 2000);
    }
  };

  // VOICENOTE FUNCTIONS
  const cleanupRecording = () => {
    if (recordingTimerRef.current) { clearInterval(recordingTimerRef.current); recordingTimerRef.current = null; }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") { try { mediaRecorderRef.current.stop(); } catch (e) {} }
    mediaRecorderRef.current = null;
    if (recordingStreamRef.current) { recordingStreamRef.current.getTracks().forEach(t => t.stop()); recordingStreamRef.current = null; }
    audioChunksRef.current = []; setRecordingTime(0); setIsRecording(false);
  };

  const startVoiceNote = async () => {
    if (!user) return alert("Please login to send voice notes");
    if (!chatWsRef.current || chatWsRef.current.readyState !== WebSocket.OPEN) { alert("⚠️ Chat not connected."); connectChat(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordingStreamRef.current = stream; audioChunksRef.current = [];
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus") ? "audio/webm;codecs=opus" : MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : MediaRecorder.isTypeSupported("audio/ogg;codecs=opus") ? "audio/ogg;codecs=opus" : "";
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      recorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) audioChunksRef.current.push(e.data); };
      recorder.onstop = async () => {
        setVoiceNoteSending(true);
        try {
          const audioBlob = new Blob(audioChunksRef.current, { type: mimeType || "audio/webm" });
          if (audioBlob.size > 1.5 * 1024 * 1024) { alert("❌ Voice note too long (max ~1.5MB)."); setVoiceNoteSending(false); cleanupRecording(); return; }
          const reader = new FileReader();
          reader.onloadend = () => {
            if (chatWsRef.current && chatWsRef.current.readyState === WebSocket.OPEN)
              chatWsRef.current.send(JSON.stringify({ type: "voice", username: user.username, avatar: profilePic || "", audio: reader.result, duration: recordingTime, mimeType: mimeType || "audio/webm" }));
            else alert("⚠️ Chat disconnected while recording. Voice note not sent.");
            setVoiceNoteSending(false); cleanupRecording();
          };
          reader.onerror = () => { alert("❌ Failed to process voice note."); setVoiceNoteSending(false); cleanupRecording(); };
          reader.readAsDataURL(audioBlob);
        } catch (err) { console.error("Voice note error:", err); alert("❌ Failed to send voice note: " + err.message); setVoiceNoteSending(false); cleanupRecording(); }
      };
      recorder.start(); setIsRecording(true); setRecordingTime(0);
      recordingTimerRef.current = setInterval(() => {
        setRecordingTime((prev) => { const next = prev + 1; if (next >= 60 && mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") stopVoiceNote(); return next; });
      }, 1000);
    } catch (err) { console.error("Mic access error:", err); alert("❌ Microphone access denied: " + err.message); }
  };

  const stopVoiceNote = () => { if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") mediaRecorderRef.current.stop(); if (recordingTimerRef.current) { clearInterval(recordingTimerRef.current); recordingTimerRef.current = null; } setIsRecording(false); };
  const cancelVoiceNote = () => { cleanupRecording(); };
  const formatDuration = (seconds) => { const mins = Math.floor(seconds / 60); const secs = seconds % 60; return `${mins}:${secs.toString().padStart(2, "0")}`; };

  // SEND AUDIO FILE IN GLOBAL CHAT
  const sendChatAudioFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!user) return alert("Please login to send audio files");
    if (!chatWsRef.current || chatWsRef.current.readyState !== WebSocket.OPEN) { alert("⚠️ Chat not connected."); e.target.value = ""; return; }
    if (!file.type.startsWith("audio/")) { alert("❌ Please select an audio file (MP3, WAV, OGG, M4A, etc.)"); e.target.value = ""; return; }
    if (file.size > 5 * 1024 * 1024) { alert("❌ Audio file too large (max 5MB)."); e.target.value = ""; return; }
    const fileName = file.name.length > 30 ? file.name.substring(0, 27) + "..." : file.name;
    const reader = new FileReader();
    reader.onloadend = () => {
      if (chatWsRef.current && chatWsRef.current.readyState === WebSocket.OPEN) {
        chatWsRef.current.send(JSON.stringify({
          type: "voice",
          username: user.username,
          avatar: profilePic || "",
          audio: reader.result,
          duration: 0,
          mimeType: file.type || "audio/mpeg",
          fileName: fileName,
          isFile: true
        }));
      } else { alert("⚠️ Disconnected. Audio file not sent."); }
    };
    reader.onerror = () => { alert("❌ Failed to read audio file."); };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  // FORGOT PASSWORD
  const handleForgotPassword = async () => {
    if (!forgotEmail.trim()) { setForgotError("Please enter your email address"); setForgotMessage(""); return; }
    setForgotLoading(true); setForgotError(""); setForgotMessage("");
    try {
      const res = await fetch(`${FORGOT_PASSWORD_API}/request-reset`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: forgotEmail.trim() }) });
      const data = await res.json();
      if (res.ok && data.success) { setForgotMessage("✅ Password reset link sent! Check your email inbox."); setForgotEmail(""); }
      else setForgotError(data.error || data.message || "Failed to send reset link. Please try again.");
    } catch (err) { setForgotError("Failed to connect to the password reset service. Please try again."); }
    setForgotLoading(false);
  };

  const openForgotPassword = () => { setShowAuth(false); setShowForgotPassword(true); setForgotEmail(""); setForgotMessage(""); setForgotError(""); };

  const handleAuth = async () => {
    if (!authUsername.trim() || !authPassword.trim()) return alert("Please enter username and password");
    if (!authEmail.trim()) return alert("Please enter your email address");
    try {
      const payload = authMode === "login"
        ? { email: authEmail.trim(), username: authUsername, password: authPassword }
        : { username: authUsername, email: authEmail, password: authPassword };
      const res = await fetch(`${AUTH_API}/${authMode === "login" ? "login" : "signup"}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await res.json();
      if (data.error) return alert("❌ " + data.error);
      localStorage.setItem("naijaflix_token", data.token);
      setUser(data.user);
      if (data.user.profilePic) setProfilePic(data.user.profilePic);
      if (data.user.creatorId) setCreatorId(data.user.creatorId);
      setShowAuth(false); setAuthUsername(""); setAuthEmail(""); setAuthPassword("");
      if (authMode === "signup") alert("✅ Account created! Welcome to NaijaFlix");
    } catch (err) { alert("❌ Failed to connect to auth server"); }
  };

  const handleLogout = async () => {
    localStorage.removeItem("naijaflix_token"); setUser(null); setProfilePic(""); setCreatorId(""); setCreatorDashboard(null); setIsVerifiedCreator(false); setShowProfile(false);
    disconnectChat(); closePrivateChat(); setShowChat(false); alert("👋 Logged out. See you soon!");
  };

  const endLive = async () => {
    if (!confirm("End the live stream? This will disconnect the broadcaster.")) return;
    setEndingLive(true);
    try { await fetch(`${LIVE_API}/api/end-live`, { method: "POST" }); cleanupWebcam(); setIsLive(false); alert("✅ Stream ended."); } catch { alert("Failed to end stream"); }
    setEndingLive(false);
  };

  const uploadProfilePic = async (e) => {
    const file = e.target.files[0]; if (!file) return;
    try {
      const filename = encodeURIComponent(file.name); const contentType = encodeURIComponent(file.type || "image/jpeg"); const key = localStorage.getItem("adminKey") || "";
      const res = await fetch(`${API_URL}/api/upload/single?filename=${filename}&contentType=${contentType}`, { method: "POST", body: file, headers: { "x-admin-key": key } });
      const data = await res.json();
      if (data.success) { const token = getToken(); await fetch(`${AUTH_API}/update-profile`, { method: "POST", headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` }, body: JSON.stringify({ profilePic: data.publicUrl }) }); setProfilePic(data.publicUrl); alert("✅ Profile picture updated!"); }
      else alert("❌ " + (data.error || "Upload failed"));
    } catch (err) { alert("Failed to upload profile picture"); }
  };

  const saveAdminKey = () => { if (!adminKeyInput.trim()) return alert("Enter your admin key"); localStorage.setItem("adminKey", adminKeyInput); setAdminKey(adminKeyInput); setShowAdminSetup(false); setAdminKeyInput(""); alert("✅ Admin key saved!"); };
  const clearAdminKey = () => { localStorage.removeItem("adminKey"); setAdminKey(""); alert("Admin key removed."); };

  const fetchMovies = async () => {
    setLoading(true); setLoadError(false);
    try {
      const res = await axios.get(`${API_URL}/movies?t=${Date.now()}`); const moviesData = Array.isArray(res.data) ? res.data : (res.data.movies || []); setMovies(moviesData);
      try { const likeRes = await axios.get(`${API_URL}/movies/likes`); if (likeRes.data && Array.isArray(likeRes.data)) setLikeCounts(Object.fromEntries(likeRes.data.map(l => [l.id, l.likes]))); }
      catch { moviesData.forEach(async (m) => { try { const likeRes = await axios.get(`${API_URL}/movies/${m.id}/likes`); setLikeCounts(prev => ({ ...prev, [m.id]: likeRes.data.likes })); } catch {} }); }
    } catch (err) { console.error("Failed to load movies:", err); setLoadError(true); }
    setLoading(false);
  };

  const fetchRequests = async () => { try { const res = await axios.get(`${API_URL}/requests`); setRequests((Array.isArray(res.data) ? res.data : (res.data.requests || [])).filter(r => r.category !== "Report")); } catch (err) { console.error("Failed to load requests:", err); } };
  const fetchVerifiedCreators = async () => { try { const res = await fetch(`${TIPS_API}/creators/verified`); const data = await res.json(); if (data.verified) setVerifiedCreators(data.verified); } catch (err) { console.error("Failed to load verified creators:", err); } };

  useEffect(() => { fetchMovies(); fetchRequests(); fetchVerifiedCreators(); }, []);

  useEffect(() => {
    if (movies.length === 0) return;
    fetch(`${TIPS_API}/trending`).then(res => res.json()).then(data => {
      if (data.trending && Array.isArray(data.trending)) {
        const matched = movies.filter(m => m.approved === 1 && data.trending.some(t => String(t.movieId) === String(m.id)))
          .map(m => ({ ...m, recentViews: data.trending.find(t => String(t.movieId) === String(m.id))?.views || 0 })).sort((a, b) => (b.recentViews || 0) - (a.recentViews || 0));
        setTrendingMovies(matched);
      }
    }).catch(err => console.error("Failed to load trending:", err));
  }, [movies]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search); const movieId = params.get("movie");
    if (movieId && movies.length > 0) { const m = movies.find((x) => String(x.id) === String(movieId)); if (m) setSelectedMovie(m); }
  }, [movies]);

  const handleDelete = async (id) => { if (!adminKey) return alert("⚠️ Admin key required."); if (confirm('Delete this movie?')) { setDeleteLoading(true); try { await axios.delete(`${API_URL}/movies/${id}`, { headers: { "x-admin-key": adminKey } }); fetchMovies(); } catch (err) { alert("Failed to delete: " + (err.response?.data?.error || "Unknown error")); } setDeleteLoading(false); } };
  const approveMovie = async (id) => { if (!adminKey) return alert("⚠️ Admin key required."); setApproveLoading(true); try { await axios.post(`${API_URL}/movies/${id}/approve`, {}, { headers: { "x-admin-key": adminKey } }); alert("✅ Movie approved!"); fetchMovies(); } catch (err) { alert("Failed to approve: " + (err.response?.data?.error || "Unknown error")); } setApproveLoading(false); };

  const saveProgress = (movie, progress) => { if (!isFinite(progress) || progress <= 0) return; let saved = JSON.parse(localStorage.getItem("continueWatching") || "[]"); saved = saved.filter(m => m.id !== movie.id); if (progress > 0 && progress < 95) saved.unshift({ ...movie, progress, savedAt: Date.now() }); saved = saved.slice(0, 10); localStorage.setItem("continueWatching", JSON.stringify(saved)); setContinueWatching(saved); };
  const handleTimeUpdate = (e, movie) => { const now = Date.now(); if (now - lastSaveRef.current < 5000) return; if (!isFinite(e.target.duration) || e.target.duration === 0) return; lastSaveRef.current = now; const progress = (e.target.currentTime / e.target.duration) * 100; saveProgress(movie, progress); };
  const trackView = async (movieId) => { try { await fetch(`${TIPS_API}/track-view`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ movieId }) }); } catch (err) { console.error("View tracking error:", err); } };
  const tipCreator = async (creatorId, amountNaira, viewerEmail) => { if (!creatorId) return alert("This movie has no creator assigned yet."); if (tipLoading) return; const amountKobo = amountNaira * 100; setTipLoading(true); try { const res = await fetch(`${TIPS_API}/tips`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ creatorId, viewerEmail, amountKobo }) }); const data = await res.json(); if (data.success) window.location.href = data.authorizationUrl; else alert("❌ " + (data.error || "Failed to start payment")); } catch (err) { alert("Failed to send tip"); } setTipLoading(false); };

  const fetchDashboard = async (id) => { try { const res = await fetch(`${TIPS_API}/creators/${id}`); const data = await res.json(); if (data.error) { alert("❌ " + data.error); return; } setCreatorDashboard(data); const verified = !!(data.is_verified || (data.creator && data.creator.is_verified)); setIsVerifiedCreator(verified); } catch (err) { alert("Failed to load dashboard"); } };
  const checkVerification = async () => { if (!creatorId) return; try { const res = await fetch(`${TIPS_API}/creators/check-verification`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ creatorId }) }); const data = await res.json(); if (data.verified) { alert("🎉 " + (data.message || "You are now verified!")); setIsVerifiedCreator(true); fetchDashboard(creatorId); fetchVerifiedCreators(); } else if (data.alreadyVerified) { setIsVerifiedCreator(true); alert("✅ You're already verified!"); } else alert("Not eligible yet. " + data.reason); } catch (err) { alert("Failed to check verification"); } };
  const fetchBanks = async () => { try { const res = await fetch(`${TIPS_API}/banks`); const data = await res.json(); if (data.status && data.data) setBanks(data.data); } catch (err) { console.error("Failed to load banks:", err); } };

  const registerCreator = async () => {
    if (!creatorName.trim() || !creatorEmail.trim() || !creatorAccountNumber.trim() || !creatorBankCode.trim()) return alert("Please fill in all fields");
    if (registerLoading) return; setRegisterLoading(true);
    try { const res = await fetch(`${TIPS_API}/creators`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: creatorName, email: creatorEmail, accountNumber: creatorAccountNumber, bankCode: creatorBankCode }) }); const data = await res.json();
      if (data.success) { setCreatorId(data.creatorId); setIsVerifiedCreator(false); setShowCreatorSignup(false); const token = getToken(); await fetch(`${AUTH_API}/update-profile`, { method: "POST", headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` }, body: JSON.stringify({ creatorId: data.creatorId }) }); alert("✅ Creator account created!"); fetchDashboard(data.creatorId); }
      else alert("❌ " + (data.error || "Failed to register"));
    } catch (err) { alert("Failed to register as creator"); }
    setRegisterLoading(false);
  };

  const requestPayout = async () => { if (!creatorId) return; if (payoutLoading) return; if (!confirm("Request payout for your available balance?")) return; setPayoutLoading(true); try { const res = await fetch(`${TIPS_API}/payouts/request`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ creatorId }) }); const data = await res.json(); if (data.success) { alert("✅ Payout initiated!"); fetchDashboard(creatorId); } else alert("❌ " + (data.error || "Payout failed")); } catch (err) { alert("Failed to request payout"); } setPayoutLoading(false); };
  const assignMovieToCreator = async (movieId, cId) => { try { const res = await fetch(`${TIPS_API}/assign-movie`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ movieId, creatorId: cId }) }); const data = await res.json(); if (data.success) alert("✅ Movie assigned to creator!"); else alert("❌ " + (data.error || "Failed to assign")); } catch (err) { alert("Failed to assign movie"); } };

  const handleUploadComplete = async (uploadedMovie) => {
    await fetchMovies();
    try {
      const movieToModerate = uploadedMovie || null;
      if (!movieToModerate) {
        const res = await axios.get(`${API_URL}/movies?t=${Date.now()}`); const allMovies = res.data; const latest = allMovies[0];
        if (latest && latest.posterUrl) { await fetch("https://moviebox-moderator.umoruanthony345.workers.dev/moderate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ movieId: latest.id, posterUrl: latest.posterUrl }) }); await fetchMovies(); }
        if (creatorId) { const unassigned = allMovies.filter(m => !m.creator_id).sort((a, b) => b.id - a.id); if (unassigned.length > 0) { await assignMovieToCreator(unassigned[0].id, creatorId); alert("✅ Video uploaded and auto-assigned to your creator account!"); } }
        return;
      }
      if (movieToModerate.posterUrl) { await fetch("https://moviebox-moderator.umoruanthony345.workers.dev/moderate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ movieId: movieToModerate.id, posterUrl: movieToModerate.posterUrl }) }); await fetchMovies(); }
      if (creatorId && movieToModerate.id) { await assignMovieToCreator(movieToModerate.id, creatorId); alert("✅ Video uploaded and auto-assigned to your creator account!"); }
    } catch (err) { console.error("Upload complete error:", err); }
  };

  const handleDownload = async (movie) => { try { alert("📥 Downloading for offline..."); await downloadVideo(movie.videoUrl, movie.title, { onProgress: (p) => console.log(`Download: ${Math.round(p * 100)}%`) }); alert("✅ Downloaded! You can now watch this movie offline."); } catch (err) { alert("❌ Download failed: " + err.message); } };
  const toggleLike = async (movieId) => { if (!user) return alert("Please login to like"); try { const res = await axios.post(`${API_URL}/movies/${movieId}/likes`, { username: user.username }); if (res.data.success) { let liked = [...likedMovies]; if (res.data.action === "liked") liked.push(movieId); else liked = liked.filter(id => id !== movieId); setLikedMovies(liked); localStorage.setItem("likedMovies", JSON.stringify(liked)); setLikeCounts(prev => ({ ...prev, [movieId]: res.data.likes })); } } catch (err) { alert("Failed to like"); } };
  const handleShare = async (movie) => { const shareUrl = `https://og.naijaflix.site/movie/${movie.id}`; const shareText = `🎬 Check out "${movie.title}" on NaijaFlix!`; if (navigator.share) { try { await navigator.share({ title: movie.title, text: shareText, url: shareUrl }); } catch (err) {} } else { try { await navigator.clipboard.writeText(`${shareText} ${shareUrl}`); alert("🔗 Link copied!"); } catch (err) { prompt("Copy this link:", `${shareText} ${shareUrl}`); } } };
  const fetchComments = async (movieId) => { try { const res = await axios.get(`${API_URL}/movies/${movieId}/comments`); setAllComments(prev => ({ ...prev, [movieId]: res.data })); } catch (err) { console.error("Failed to load comments:", err); } };
  const submitComment = async (movieId) => { if (!user) return alert("Please login to comment"); if (!commentText.trim()) return; try { const res = await axios.post(`${API_URL}/movies/${movieId}/comments`, { username: user.username, text: commentText }); if (res.data.success) { setCommentText(""); fetchComments(movieId); } } catch (err) { alert("Failed to comment"); } };
  const deleteComment = async (commentId, movieId) => { if (!adminKey) return alert("⚠️ Admin key required."); try { await axios.delete(`${API_URL}/comments/${commentId}`, { headers: { "x-admin-key": adminKey } }); fetchComments(movieId); } catch (err) { alert("Failed to delete comment"); } };
  const voteRequest = async (id) => { const voterId = localStorage.getItem("voterId") || `user_${Date.now()}`; localStorage.setItem("voterId", voterId); try { await axios.post(`${API_URL}/requests/${id}/vote`, { voter: voterId }); fetchRequests(); } catch (err) { alert(err.response?.data?.error || "Failed to vote"); } };
  const submitRequest = async () => { if (!reqTitle.trim()) return alert("Please enter a movie title"); try { await axios.post(`${API_URL}/requests`, { title: reqTitle, category: reqCategory, description: reqDesc }); setReqTitle(""); setReqDesc(""); fetchRequests(); alert("✅ Request submitted!"); } catch (err) { alert("Failed to submit request"); } };
  const deleteRequest = async (id) => { if (!adminKey) return alert("⚠️ Admin key required."); try { await axios.delete(`${API_URL}/requests/${id}`, { headers: { "x-admin-key": adminKey } }); fetchRequests(); } catch (err) { alert("Failed to delete request"); } };
  const reportMovie = async (movie) => { const reason = prompt("Why are you reporting this video?"); if (!reason || !reason.trim()) return; const sanitizedReason = reason.trim().replace(/[<>]/g, ''); try { try { await axios.post(`${API_URL}/reports`, { movieId: movie.id, title: movie.title, reason: sanitizedReason, reporter: user?.username || "anonymous" }); alert("✅ Reported!"); } catch { await axios.post(`${API_URL}/requests`, { title: `🚨 REPORT: ${movie.title}`, category: "Report", description: `Movie ID: ${movie.id} - ${sanitizedReason}` }); alert("✅ Reported!"); } } catch (err) { alert("Failed to report"); } };

  const filtered = useMemo(() => movies.filter(m => {
    if (appSettings.familyMode && (m.category === 'Shorts' || m.category === 'Drama')) return false;
    const matchSearch = (m.title && m.title.toLowerCase().includes(search.toLowerCase())) || (m.description && m.description.toLowerCase().includes(search.toLowerCase()));
    const matchCat = category === "All" || m.category === category;
    const moodCats = mood ? moods.find(mo => mo.label === mood)?.cats : null;
    const matchMood = !mood || (moodCats && moodCats.includes(m.category));
    return m.approved === 1 && matchSearch && matchCat && matchMood;
  }), [movies, search, category, mood, appSettings.familyMode]);

  const moviesByCategory = useMemo(() => {
    const result = {};
    if (category === "All" && !search && !mood) { categories.slice(1).forEach(cat => { if (appSettings.familyMode && (cat === 'Shorts' || cat === 'Drama')) return; const catMovies = movies.filter(m => m.category === cat && m.approved === 1); if (catMovies.length > 0) result[cat] = catMovies; }); }
    else { if (filtered.length > 0) result["Results"] = filtered; }
    return result;
  }, [filtered, category, search, mood, movies, appSettings.familyMode]);

  const isVerified = isVerifiedCreator || (creatorDashboard && (creatorDashboard.is_verified || (creatorDashboard.creator && creatorDashboard.creator.is_verified)));
  const openProfile = () => { setShowProfile(true); if (creatorId) fetchDashboard(creatorId); };
  return (
    <ErrorBoundary>
    <div className="home">
      <div className="nav">
        <div className="nav-left"><span className="nav-logo">🎬NaijaFlix</span></div>
        <div className="nav-right" style={{ display: "flex", gap: "8px", alignItems: "center" }}>
          {user ? (
            <>
              <div style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: "6px" }} onClick={openProfile}>
                {profilePic ? <img src={profilePic} alt="profile" style={{ width: "28px", height: "28px", borderRadius: "50%", objectFit: "cover" }} /> : <span style={{ fontSize: "20px" }}>👤</span>}
                <span style={{ fontSize: "14px", color: "#888", display: "inline-flex", alignItems: "center", gap: "2px" }}>@{user.username}{isVerified && <VerifiedBadge size={14} />}</span>
              </div>
              <button className="theme-toggle" onClick={handleLogout} style={{ fontSize: "14px" }}>🚪 Logout</button>
            </>
          ) : <button className="theme-toggle" onClick={() => { setAuthMode("login"); setShowAuth(true); }} style={{ fontSize: "14px" }}>🔑 Login</button>}
          <button className="theme-toggle" onClick={() => { setShowCreatorDashboard(!showCreatorDashboard); if (creatorId) fetchDashboard(creatorId); }} style={{ fontSize: "16px" }}>💰 Creator</button>
          <button className="theme-toggle" onClick={() => setShowAdminSetup(true)} style={{ fontSize: "16px" }}>⚙️</button>
          <button className="theme-toggle" onClick={() => setShowLive(true)} style={{ fontSize: "16px", color: isLive ? "#e50914" : undefined }}>🔴 Live</button>
          <button className="theme-toggle" onClick={() => { if (!showChat) { setShowChat(true); connectChat(); } else { setShowChat(false); disconnectChat(); } }} style={{ fontSize: "16px" }}>💬 Chat</button>
          <button className="theme-toggle" onClick={() => setShowRequests(!showRequests)} style={{ fontSize: "16px" }}>🎯 Requests</button>
          <Help />
          <button className="theme-toggle" onClick={() => setShowSettings(true)} style={{ fontSize: "16px" }}>☰</button>
          <button className="theme-toggle" onClick={() => setDark(!dark)}>{dark ? "☀️" : "🌙"}</button>
        </div>
      </div>

      {showAuth && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }}>
          <div style={{ background: "var(--card)", borderRadius: "12px", padding: "24px", maxWidth: "350px", width: "90%", border: "1px solid var(--border)" }}>
            <h2 style={{ marginBottom: "16px", textAlign: "center" }}>{authMode === "login" ? "🔑 Login" : "📝 Sign Up"}</h2>
            <input type="email" placeholder="Email address" value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} style={{ width: "100%", padding: "12px", marginBottom: "12px", borderRadius: "6px", border: "1px solid var(--border)", background: "var(--bg)", color: "var(--text)", boxSizing: "border-box" }} />
            <input type="text" placeholder="Username" value={authUsername} onChange={(e) => setAuthUsername(e.target.value)} style={{ width: "100%", padding: "12px", marginBottom: "12px", borderRadius: "6px", border: "1px solid var(--border)", background: "var(--bg)", color: "var(--text)", boxSizing: "border-box" }} />
            <input type="password" placeholder="Password" value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} style={{ width: "100%", padding: "12px", marginBottom: "16px", borderRadius: "6px", border: "1px solid var(--border)", background: "var(--bg)", color: "var(--text)", boxSizing: "border-box" }} />
            <button onClick={handleAuth} style={{ width: "100%", padding: "12px", background: "var(--red)", color: "white", border: "none", borderRadius: "6px", cursor: "pointer", fontWeight: "600", marginBottom: "12px" }}>{authMode === "login" ? "Login" : "Create Account"}</button>
            <p style={{ textAlign: "center", fontSize: "14px", color: "#888" }}>{authMode === "login" ? <>Don't have an account? <span style={{ color: "var(--red)", cursor: "pointer" }} onClick={() => setAuthMode("signup")}>Sign Up</span></> : <>Already have an account? <span style={{ color: "var(--red)", cursor: "pointer" }} onClick={() => setAuthMode("login")}>Login</span></>}</p>
            {authMode === "login" && <p style={{ textAlign: "center", fontSize: "14px", marginTop: "8px" }}><span style={{ color: "#1DA1F2", cursor: "pointer", textDecoration: "underline" }} onClick={openForgotPassword}>🔑 Forgot Password?</span></p>}
            <button onClick={() => setShowAuth(false)} style={{ width: "100%", padding: "10px", background: "transparent", color: "#888", border: "none", cursor: "pointer", marginTop: "8px" }}>Cancel</button>
          </div>
        </div>
      )}

      {showForgotPassword && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }}>
          <div style={{ background: "var(--card)", borderRadius: "12px", padding: "24px", maxWidth: "380px", width: "90%", border: "1px solid var(--border)" }}>
            <h2 style={{ marginBottom: "16px", textAlign: "center" }}>🔑 Forgot Password</h2>
            <p style={{ fontSize: "13px", color: "#888", marginBottom: "16px", textAlign: "center" }}>Enter your email address and we'll send you a link to reset your password.</p>
            <input type="email" placeholder="Enter your email address" value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") handleForgotPassword(); }} style={{ width: "100%", padding: "12px", marginBottom: "12px", borderRadius: "6px", border: "1px solid var(--border)", background: "var(--bg)", color: "var(--text)", boxSizing: "border-box" }} />
            {forgotError && <p style={{ fontSize: "13px", color: "#f44336", marginBottom: "12px", textAlign: "center" }}>{forgotError}</p>}
            {forgotMessage && <p style={{ fontSize: "13px", color: "#4CAF50", marginBottom: "12px", textAlign: "center" }}>{forgotMessage}</p>}
            <button onClick={handleForgotPassword} disabled={forgotLoading} style={{ width: "100%", padding: "12px", background: "var(--red)", color: "white", border: "none", borderRadius: "6px", cursor: "pointer", fontWeight: "600", marginBottom: "12px", opacity: forgotLoading ? 0.6 : 1 }}>{forgotLoading ? "Sending..." : "Send Reset Link"}</button>
            <button onClick={() => { setShowForgotPassword(false); setForgotEmail(""); setForgotMessage(""); setForgotError(""); }} style={{ width: "100%", padding: "10px", background: "transparent", color: "#888", border: "none", cursor: "pointer" }}>← Back to Login</button>
          </div>
        </div>
      )}

      {showAdminSetup && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }}>
          <div style={{ background: "var(--card)", borderRadius: "12px", padding: "24px", maxWidth: "350px", width: "90%", border: "1px solid var(--border)" }}>
            <h2 style={{ marginBottom: "16px", textAlign: "center" }}>⚙️ Admin Setup</h2>
            <p style={{ fontSize: "13px", color: "#888", marginBottom: "12px", textAlign: "center" }}>Enter the admin key to upload and manage videos.</p>
            <input type="password" placeholder="Admin key" value={adminKeyInput} onChange={(e) => setAdminKeyInput(e.target.value)} style={{ width: "100%", padding: "12px", marginBottom: "12px", borderRadius: "6px", border: "1px solid var(--border)", background: "var(--bg)", color: "var(--text)", boxSizing: "border-box" }} />
            <button onClick={saveAdminKey} style={{ width: "100%", padding: "12px", background: "var(--red)", color: "white", border: "none", borderRadius: "6px", cursor: "pointer", fontWeight: "600", marginBottom: "8px" }}>Save Admin Key</button>
            {adminKey && <button onClick={clearAdminKey} style={{ width: "100%", padding: "10px", background: "transparent", color: "var(--text)", border: "1px solid var(--border)", borderRadius: "6px", cursor: "pointer" }}>Remove Admin Key</button>}
            <button onClick={() => setShowAdminSetup(false)} style={{ width: "100%", padding: "10px", background: "transparent", color: "#888", border: "none", cursor: "pointer", marginTop: "8px" }}>Cancel</button>
          </div>
        </div>
      )}

      {showProfile && user && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }} onClick={() => setShowProfile(false)}>
          <div style={{ background: "var(--card)", borderRadius: "12px", padding: "24px", maxWidth: "350px", width: "90%", border: "1px solid var(--border)", textAlign: "center" }} onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setShowProfile(false)} style={{ float: "right", background: "var(--red)", color: "white", border: "none", borderRadius: "50%", width: "32px", height: "32px", cursor: "pointer", fontSize: "16px" }}>✕</button>
            <div style={{ position: "relative", width: "80px", height: "80px", margin: "0 auto 12px" }}>
              {profilePic ? <img src={profilePic} alt="profile" style={{ width: "80px", height: "80px", borderRadius: "50%", objectFit: "cover", border: "2px solid var(--border)" }} /> : <div style={{ width: "80px", height: "80px", borderRadius: "50%", background: "var(--bg)", display: "flex", alignItems: "center", justifyContent: "center", border: "2px solid var(--border)" }}><span style={{ fontSize: "36px" }}>👤</span></div>}
              {isVerified && <div style={{ position: "absolute", bottom: "-2px", right: "-2px", background: "var(--card)", borderRadius: "50%", width: "26px", height: "26px", display: "flex", alignItems: "center", justifyContent: "center" }}><VerifiedBadge size={22} /></div>}
            </div>
            <h2 style={{ fontSize: "18px", marginBottom: "4px", display: "flex", alignItems: "center", justifyContent: "center", gap: "4px" }}>@{user.username}{isVerified && <VerifiedBadge size={16} />}</h2>
            {isVerified ? <div style={{ display: "inline-flex", alignItems: "center", gap: "4px", padding: "6px 14px", background: "rgba(29,161,242,0.1)", borderRadius: "20px", marginBottom: "16px", border: "1px solid rgba(29,161,242,0.3)" }}><VerifiedBadge size={14} /><span style={{ fontSize: "13px", fontWeight: "600", color: "#1DA1F2" }}>Verified Creator</span></div>
            : creatorId ? <div style={{ display: "inline-flex", alignItems: "center", gap: "4px", padding: "6px 14px", background: "rgba(255,193,7,0.1)", borderRadius: "20px", marginBottom: "16px", border: "1px solid rgba(255,193,7,0.3)" }}><span style={{ fontSize: "13px", fontWeight: "600", color: "#FFC107" }}>🎬 Creator (Pending Verification)</span></div>
            : <p style={{ fontSize: "13px", color: "#888", marginBottom: "16px" }}>Regular User</p>}
            <label style={{ display: "block", padding: "12px", background: "var(--red)", color: "white", borderRadius: "8px", cursor: "pointer", fontWeight: "600", fontSize: "14px", marginBottom: "8px" }}>📷 Change Profile Picture<input type="file" accept="image/*" onChange={uploadProfilePic} style={{ display: "none" }} /></label>
            {creatorId && <button onClick={() => { setShowProfile(false); setShowCreatorDashboard(true); fetchDashboard(creatorId); }} style={{ width: "100%", padding: "12px", background: "transparent", color: "var(--text)", border: "1px solid var(--border)", borderRadius: "8px", cursor: "pointer", fontWeight: "600", fontSize: "14px", marginBottom: "8px" }}>💰 Open Creator Dashboard</button>}
            {!creatorId && <button onClick={() => { setShowProfile(false); setShowCreatorSignup(true); fetchBanks(); }} style={{ width: "100%", padding: "12px", background: "transparent", color: "var(--text)", border: "1px solid var(--border)", borderRadius: "8px", cursor: "pointer", fontWeight: "600", fontSize: "14px", marginBottom: "8px" }}>🎬 Become a Creator</button>}
            {user && <button onClick={() => { setShowProfile(false); setShowResetPassword(true); }} style={{ width: "100%", padding: "12px", background: "transparent", color: "var(--text)", border: "1px solid var(--border)", borderRadius: "8px", cursor: "pointer", fontWeight: "600", fontSize: "14px", marginBottom: "8px" }}>🔑 Reset Password</button>}
            <button onClick={() => { setShowProfile(false); handleLogout(); }} style={{ width: "100%", padding: "12px", background: "transparent", color: "#f44336", border: "1px solid #f44336", borderRadius: "8px", cursor: "pointer", fontWeight: "600", fontSize: "14px" }}>🚪 Logout</button>
          </div>
        </div>
      )}

      {viewedUser && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }} onClick={() => setViewedUser(null)}>
          <div style={{ background: "var(--card)", borderRadius: "12px", padding: "24px", maxWidth: "350px", width: "90%", border: "1px solid var(--border)", textAlign: "center" }} onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setViewedUser(null)} style={{ float: "right", background: "var(--red)", color: "white", border: "none", borderRadius: "50%", width: "32px", height: "32px", cursor: "pointer", fontSize: "16px" }}>✕</button>
            <div style={{ width: "80px", height: "80px", margin: "0 auto 12px" }}>
              {viewedUser.avatar ? <img src={viewedUser.avatar} alt="profile" style={{ width: "80px", height: "80px", borderRadius: "50%", objectFit: "cover", border: "2px solid var(--border)" }} /> : <div style={{ width: "80px", height: "80px", borderRadius: "50%", background: "var(--bg)", display: "flex", alignItems: "center", justifyContent: "center", border: "2px solid var(--border)" }}><span style={{ fontSize: "36px" }}>👤</span></div>}
            </div>
            <h2 style={{ fontSize: "18px", marginBottom: "16px" }}>@{viewedUser.username}</h2>
            <button onClick={() => { const u = viewedUser; setViewedUser(null); openPrivateChat({ username: u.username, avatar: u.avatar }); }} style={{ width: "100%", padding: "12px", background: "var(--red)", color: "white", border: "none", borderRadius: "8px", cursor: "pointer", fontWeight: "600", fontSize: "14px" }}>💬 Send Message</button>
          </div>
        </div>
      )}

      {showResetPassword && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }}>
          <div style={{ background: "var(--card)", borderRadius: "12px", padding: "16px", maxWidth: "420px", width: "90%", border: "1px solid var(--border)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
              <h2 style={{ fontSize: "18px" }}>🔑 Reset Password</h2>
              <button onClick={() => setShowResetPassword(false)} style={{ background: "var(--red)", color: "white", border: "none", borderRadius: "50%", width: "32px", height: "32px", cursor: "pointer", fontSize: "16px" }}>✕</button>
            </div>
            <iframe src={RESET_PASSWORD_API} style={{ width: "100%", height: "400px", border: "1px solid var(--border)", borderRadius: "8px", background: "var(--bg)" }} title="Reset Password" />
          </div>
        </div>
      )}

      {showCreatorSignup && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }}>
          <div style={{ background: "var(--card)", borderRadius: "12px", padding: "24px", maxWidth: "400px", width: "90%", border: "1px solid var(--border)" }}>
            <h2 style={{ marginBottom: "16px", textAlign: "center" }}>💰 Become a Creator</h2>
            <p style={{ fontSize: "13px", color: "#888", marginBottom: "16px", textAlign: "center" }}>Sign up to receive tips and earn ad revenue from your videos.</p>
            <input type="text" placeholder="Your name" value={creatorName} onChange={(e) => setCreatorName(e.target.value)} style={{ width: "100%", padding: "12px", marginBottom: "12px", borderRadius: "6px", border: "1px solid var(--border)", background: "var(--bg)", color: "var(--text)", boxSizing: "border-box" }} />
            <input type="email" placeholder="Email address" value={creatorEmail} onChange={(e) => setCreatorEmail(e.target.value)} style={{ width: "100%", padding: "12px", marginBottom: "12px", borderRadius: "6px", border: "1px solid var(--border)", background: "var(--bg)", color: "var(--text)", boxSizing: "border-box" }} />
            <input type="text" placeholder="Bank account number" value={creatorAccountNumber} onChange={(e) => setCreatorAccountNumber(e.target.value)} style={{ width: "100%", padding: "12px", marginBottom: "12px", borderRadius: "6px", border: "1px solid var(--border)", background: "var(--bg)", color: "var(--text)", boxSizing: "border-box" }} />
            <select value={creatorBankCode} onChange={(e) => setCreatorBankCode(e.target.value)} onClick={fetchBanks} style={{ width: "100%", padding: "12px", marginBottom: "16px", borderRadius: "6px", border: "1px solid var(--border)", background: "var(--bg)", color: "var(--text)", boxSizing: "border-box" }}>
              <option value="">Select your bank</option>
              {banks.map(b => <option key={b.code} value={b.code}>{b.name}</option>)}
            </select>
            <button onClick={registerCreator} disabled={registerLoading} style={{ width: "100%", padding: "12px", background: "var(--red)", color: "white", border: "none", borderRadius: "6px", cursor: "pointer", fontWeight: "600", marginBottom: "8px", opacity: registerLoading ? 0.6 : 1 }}>{registerLoading ? "Registering..." : "Register as Creator"}</button>
            <button onClick={() => setShowCreatorSignup(false)} style={{ width: "100%", padding: "10px", background: "transparent", color: "#888", border: "none", cursor: "pointer" }}>Cancel</button>
          </div>
        </div>
      )}

      {showCreatorDashboard && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999, overflow: "auto" }}>
          <div style={{ background: "var(--card)", borderRadius: "12px", padding: "24px", maxWidth: "500px", width: "90%", border: "1px solid var(--border)", marginTop: "20px", marginBottom: "20px" }}>
            <button onClick={() => setShowCreatorDashboard(false)} style={{ float: "right", background: "var(--red)", color: "white", border: "none", borderRadius: "50%", width: "32px", height: "32px", cursor: "pointer", fontSize: "16px" }}>✕</button>
            <h2 style={{ marginBottom: "16px" }}>💰 Creator Dashboard</h2>
            {isVerified && <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "16px", padding: "10px 14px", background: "var(--bg)", borderRadius: "8px", border: "1px solid var(--border)" }}><VerifiedBadge size={18} /><span style={{ fontSize: "14px", fontWeight: "600", color: "#1DA1F2" }}>Verified Creator</span></div>}
            {!creatorId ? <div style={{ textAlign: "center", padding: "20px" }}><p style={{ color: "#888", marginBottom: "16px" }}>You're not registered as a creator yet.</p><button onClick={() => { setShowCreatorSignup(true); fetchBanks(); }} style={{ padding: "12px 24px", background: "var(--red)", color: "white", border: "none", borderRadius: "6px", cursor: "pointer", fontWeight: "600" }}>Become a Creator</button></div>
            : !creatorDashboard ? <div style={{ textAlign: "center", padding: "20px" }}><button onClick={() => fetchDashboard(creatorId)} style={{ padding: "12px 24px", background: "var(--red)", color: "white", border: "none", borderRadius: "6px", cursor: "pointer", fontWeight: "600" }}>Load My Dashboard</button></div>
            : (
              <>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "16px" }}>
                  <div style={{ background: "var(--bg)", padding: "16px", borderRadius: "8px", border: "1px solid var(--border)" }}><p style={{ color: "#888", fontSize: "13px" }}>Total Views</p><p style={{ color: "var(--text)", fontSize: "22px", fontWeight: "bold" }}>{(creatorDashboard.stats.totalViews || 0).toLocaleString()}</p></div>
                  <div style={{ background: "var(--bg)", padding: "16px", borderRadius: "8px", border: "1px solid var(--border)" }}><p style={{ color: "#888", fontSize: "13px" }}>Ad Revenue (55%)</p><p style={{ color: "var(--text)", fontSize: "22px", fontWeight: "bold" }}>₦{creatorDashboard.stats.creatorAdShareNaira}</p></div>
                  <div style={{ background: "var(--bg)", padding: "16px", borderRadius: "8px", border: "1px solid var(--border)" }}><p style={{ color: "#888", fontSize: "13px" }}>Tips Received</p><p style={{ color: "var(--text)", fontSize: "22px", fontWeight: "bold" }}>₦{creatorDashboard.stats.totalTipsNaira}</p></div>
                  <div style={{ background: "var(--bg)", padding: "16px", borderRadius: "8px", border: "1px solid var(--border)" }}><p style={{ color: "#888", fontSize: "13px" }}>Total Earnings</p><p style={{ color: "var(--text)", fontSize: "22px", fontWeight: "bold" }}>₦{creatorDashboard.stats.totalEarningsNaira}</p></div>
                  <div style={{ background: "var(--bg)", padding: "16px", borderRadius: "8px", border: "1px solid var(--border)" }}><p style={{ color: "#888", fontSize: "13px" }}>Paid Out</p><p style={{ color: "var(--text)", fontSize: "22px", fontWeight: "bold" }}>₦{creatorDashboard.stats.totalPaidOutNaira}</p></div>
                  <div style={{ background: "var(--bg)", padding: "16px", borderRadius: "8px", border: "1px solid var(--border)" }}><p style={{ color: "#888", fontSize: "13px" }}>Available Balance</p><p style={{ color: creatorDashboard.stats.eligibleForPayout ? "#4CAF50" : "var(--text)", fontSize: "22px", fontWeight: "bold" }}>₦{creatorDashboard.stats.balanceNaira}</p>{creatorDashboard.stats.eligibleForPayout && <p style={{ color: "#4CAF50", fontSize: "11px" }}>✓ Eligible for payout</p>}</div>
                </div>
                <h3 style={{ fontSize: "15px", marginBottom: "8px" }}>Your Movies</h3>
                <div style={{ maxHeight: "200px", overflowY: "auto", marginBottom: "16px" }}>
                  {(creatorDashboard.movies || []).length === 0 ? <p style={{ color: "#888", fontSize: "13px" }}>No movies assigned yet.</p>
                  : (creatorDashboard.movies || []).map(m => <div key={m.id} style={{ display: "flex", justifyContent: "space-between", padding: "10px", background: "var(--bg)", borderRadius: "6px", marginBottom: "6px", border: "1px solid var(--border)" }}><span style={{ fontSize: "13px" }}>{m.title}</span><span style={{ fontSize: "13px", color: "#888" }}>{(m.views || 0).toLocaleString()} views</span></div>)}
                </div>
                {creatorDashboard.stats.eligibleForPayout && <button onClick={requestPayout} disabled={payoutLoading} style={{ width: "100%", padding: "14px", background: "#4CAF50", color: "white", border: "none", borderRadius: "8px", cursor: "pointer", fontWeight: "bold", fontSize: "16px", opacity: payoutLoading ? 0.6 : 1 }}>{payoutLoading ? "Processing..." : `Request Payout (₦${creatorDashboard.stats.balanceNaira})`}</button>}
                {!creatorDashboard.stats.eligibleForPayout && <p style={{ textAlign: "center", fontSize: "12px", color: "#888" }}>Minimum payout: ₦10,000</p>}
                {!isVerified && <button onClick={checkVerification} style={{ width: "100%", padding: "12px", background: "#1DA1F2", color: "white", border: "none", borderRadius: "8px", cursor: "pointer", fontWeight: "600", fontSize: "14px", marginTop: "12px" }}>✅ Check Verification Eligibility</button>}
              </>
            )}
          </div>
        </div>
      )}

      {showSettings && <Settings user={user} onLogout={() => { handleLogout(); setShowSettings(false); }} settings={appSettings} setSettings={setAppSettings} />}

      <div style={{ padding: "16px", maxWidth: "1200px", margin: "0 auto" }}>
        <div className="search-bar"><input type="text" placeholder="🔍 Search movies..." value={search} onChange={(e) => setSearch(e.target.value)} className="search-input" /></div>
        <div style={{ marginBottom: "16px" }}>
          <p style={{ fontSize: "14px", color: "#888", marginBottom: "8px" }}>What's your mood?</p>
          <div className="category-pills">
            <button className={`pill ${mood === "" ? "pill-active" : ""}`} onClick={() => setMood("")}>📺 All</button>
            {moods.map(mo => <button key={mo.label} className={`pill ${mood === mo.label ? "pill-active" : ""}`} onClick={() => setMood(mo.label)}>{mo.emoji} {mo.label}</button>)}
          </div>
        </div>
        <div className="category-pills">{categories.map(cat => <button key={cat} className={`pill ${category === cat ? "pill-active" : ""}`} onClick={() => setCategory(cat)}>{cat}</button>)}</div>
        {adminKey && <R2Uploader onUpload={handleUploadComplete} />}
        {showRequests && (
          <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: "12px", padding: "20px", marginBottom: "20px" }}>
            <h2 style={{ marginBottom: "16px" }}>🎯 Request a Movie</h2>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "20px" }}>
              <input type="text" placeholder="Movie title you want..." value={reqTitle} onChange={(e) => setReqTitle(e.target.value)} style={{ flex: 1, minWidth: "200px", padding: "10px", borderRadius: "6px", border: "1px solid var(--border)", background: "var(--bg)", color: "var(--text)" }} />
              <select value={reqCategory} onChange={(e) => setReqCategory(e.target.value)} style={{ padding: "10px", borderRadius: "6px", border: "1px solid var(--border)", background: "var(--bg)", color: "var(--text)" }}>{categories.slice(1).map(c => <option key={c}>{c}</option>)}</select>
              <input type="text" placeholder="Description (optional)" value={reqDesc} onChange={(e) => setReqDesc(e.target.value)} style={{ flex: 1, minWidth: "200px", padding: "10px", borderRadius: "6px", border: "1px solid var(--border)", background: "var(--bg)", color: "var(--text)" }} />
              <button onClick={submitRequest} style={{ padding: "10px 20px", background: "var(--red)", color: "white", border: "none", borderRadius: "6px", cursor: "pointer", fontWeight: "600" }}>Submit</button>
            </div>
            {requests.length === 0 ? <p style={{ color: "#888", textAlign: "center" }}>No requests yet.</p>
            : <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>{requests.map(req => <div key={req.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px", border: "1px solid var(--border)", borderRadius: "8px", background: "var(--bg)" }}><div style={{ flex: 1 }}><h3 style={{ fontSize: "16px", marginBottom: "4px" }}>{req.title}</h3><div style={{ display: "flex", gap: "8px", alignItems: "center" }}><span style={{ fontSize: "12px", background: "var(--red)", color: "white", padding: "2px 8px", borderRadius: "10px" }}>{req.category}</span>{req.description && <span style={{ fontSize: "12px", color: "#888" }}>{req.description}</span>}</div></div><div style={{ display: "flex", alignItems: "center", gap: "8px" }}><button onClick={() => voteRequest(req.id)} style={{ padding: "6px 12px", background: "var(--red)", color: "white", border: "none", borderRadius: "6px", cursor: "pointer", fontSize: "14px" }}>👍 {req.votes || 0}</button>{adminKey && <button onClick={() => deleteRequest(req.id)} style={{ padding: "6px 10px", background: "transparent", color: "#f44336", border: "1px solid #f44336", borderRadius: "6px", cursor: "pointer", fontSize: "14px" }}>🗑️</button>}</div></div>)}</div>}
          </div>
        )}
        {loading ? <p style={{ textAlign: "center", padding: "40px", color: "#888" }}>Loading movies...</p>
        : loadError ? <div style={{ textAlign: "center", padding: "40px" }}><p style={{ color: "#f44336", marginBottom: "16px" }}>⚠️ Failed to load movies.</p><button onClick={fetchMovies} style={{ padding: "12px 24px", background: "var(--red)", color: "white", border: "none", borderRadius: "8px", cursor: "pointer", fontWeight: "600" }}>🔄 Retry</button></div>
        : (
          <>
            {continueWatching.length > 0 && (
              <div style={{ marginBottom: "24px" }}>
                <h2 style={{ fontSize: "18px", marginBottom: "12px" }}>▶️ Continue Watching</h2>
                <div className="movie-grid" style={{ display: "flex", gap: "12px", overflowX: "auto", paddingBottom: "8px" }}>
                  {continueWatching.map(m => <div key={m.id} onClick={() => setSelectedMovie(m)} style={{ minWidth: "160px", cursor: "pointer", borderRadius: "8px", overflow: "hidden", border: "1px solid var(--border)" }}><img src={m.posterUrl} alt={m.title} style={{ width: "100%", height: "90px", objectFit: "cover" }} /><div style={{ padding: "8px" }}><p style={{ fontSize: "13px", fontWeight: "600", marginBottom: "4px", display: "flex", alignItems: "center", gap: "3px" }}>{m.title}{verifiedCreators[m.creator_id] && <VerifiedBadge size={12} />}</p><div style={{ height: "3px", background: "var(--border)", borderRadius: "2px" }}><div style={{ width: `${m.progress || 0}%`, height: "100%", background: "var(--red)", borderRadius: "2px" }} /></div></div></div>)}
                </div>
              </div>
            )}
            {trendingMovies.length > 0 && (
              <div style={{ marginBottom: "24px" }}>
                <h2 style={{ fontSize: "18px", marginBottom: "12px" }}>🔥 Trending Now</h2>
                <div className="movie-grid" style={{ display: "flex", gap: "12px", overflowX: "auto", paddingBottom: "8px" }}>
                  {trendingMovies.slice(0, 20).map((m, index) => <div key={m.id} onClick={() => setSelectedMovie(m)} style={{ minWidth: "160px", cursor: "pointer", borderRadius: "8px", overflow: "hidden", border: "1px solid var(--border)", background: "var(--card)", position: "relative", transition: "transform 0.2s", flexShrink: 0 }} onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.05)")} onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}>{index < 3 && <span style={{ position: "absolute", top: "8px", left: "8px", background: "var(--red)", color: "white", fontSize: "11px", fontWeight: "700", padding: "2px 8px", borderRadius: "12px", zIndex: 2 }}>#{index + 1} Trending</span>}<div style={{ position: "relative" }}><img src={m.posterUrl} alt={m.title} style={{ width: "100%", height: "180px", objectFit: "cover" }} /><div style={{ position: "absolute", bottom: "8px", right: "8px", background: "rgba(0,0,0,0.7)", color: "white", padding: "2px 8px", borderRadius: "10px", fontSize: "11px" }}>👁️ {m.recentViews} views</div></div><div style={{ padding: "8px" }}><p style={{ fontSize: "14px", fontWeight: "600", marginBottom: "4px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", display: "flex", alignItems: "center", gap: "3px" }}>{m.title}{verifiedCreators[m.creator_id] && <VerifiedBadge size={12} />}</p><p style={{ fontSize: "12px", color: "#888" }}>{m.category}</p></div></div>)}
                </div>
              </div>
            )}
            {Object.keys(moviesByCategory).length === 0 ? <p style={{ textAlign: "center", padding: "40px", color: "#888" }}>No movies found.</p>
            : Object.entries(moviesByCategory).map(([cat, catMovies]) => <div key={cat} style={{ marginBottom: "24px" }}><h2 style={{ fontSize: "18px", marginBottom: "12px" }}>{cat}</h2><div className="movie-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: "12px" }}>{catMovies.map(m => <div key={m.id} style={{ borderRadius: "8px", overflow: "hidden", border: "1px solid var(--border)", background: "var(--card)", cursor: "pointer" }} onClick={() => setSelectedMovie(m)}><div style={{ position: "relative" }}><img src={m.posterUrl} alt={m.title} style={{ width: "100%", height: "180px", objectFit: "cover" }} /><div style={{ position: "absolute", top: "8px", right: "8px", background: "rgba(0,0,0,0.7)", color: "white", padding: "2px 8px", borderRadius: "10px", fontSize: "12px" }}>❤️ {likeCounts[m.id] || 0}</div>{verifiedCreators[m.creator_id] && <div style={{ position: "absolute", top: "8px", left: "8px", background: "rgba(29,161,242,0.9)", borderRadius: "50%", width: "20px", height: "20px", display: "flex", alignItems: "center", justifyContent: "center" }}><VerifiedBadge size={14} /></div>}</div><div style={{ padding: "8px" }}><p style={{ fontSize: "14px", fontWeight: "600", marginBottom: "4px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", display: "flex", alignItems: "center", gap: "3px" }}>{m.title}{verifiedCreators[m.creator_id] && <VerifiedBadge size={12} />}</p><p style={{ fontSize: "12px", color: "#888" }}>{m.category}{verifiedCreators[m.creator_id] && <span style={{ color: "#1DA1F2", marginLeft: "4px" }}>· {verifiedCreators[m.creator_id]}</span>}</p></div></div>)}</div></div>)}
          </>
        )}
      </div>

            {selectedMovie && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.9)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", zIndex: 9999, padding: "16px" }}>
          <button onClick={() => { setSelectedMovie(null); setShowComments(null); setShowTip(false); }} style={{ position: "absolute", top: "16px", right: "16px", background: "var(--red)", color: "white", border: "none", borderRadius: "50%", width: "40px", height: "40px", fontSize: "20px", cursor: "pointer" }}>✕</button>
          <div style={{ maxWidth: "800px", width: "100%" }}>
            <video src={`${STREAM_URL}${encodeURIComponent(selectedMovie.videoUrl)}`} poster={selectedMovie.posterUrl} controls autoPlay style={{ width: "100%", maxHeight: "60vh", borderRadius: "8px", background: "#000" }} onPlay={() => trackView(selectedMovie.id)} onTimeUpdate={(e) => handleTimeUpdate(e, selectedMovie)}>
  <track kind="subtitles" src={`https://api.naijaflix.site/subtitles/${selectedMovie.id}/en.vtt`} srcLang="en" label="English" default />
  <track kind="subtitles" src={`https://api.naijaflix.site/subtitles/${selectedMovie.id}/yo.vtt`} srcLang="yo" label="Yoruba" />
  <track kind="subtitles" src={`https://api.naijaflix.site/subtitles/${selectedMovie.id}/ha.vtt`} srcLang="ha" label="Hausa" />
  <track kind="subtitles" src={`https://api.naijaflix.site/subtitles/${selectedMovie.id}/ig.vtt`} srcLang="ig" label="Igbo" />
  <track kind="subtitles" src={`https://api.naijaflix.site/subtitles/${selectedMovie.id}/fr.vtt`} srcLang="fr" label="French" />
</video>
            <div style={{ marginTop: "12px", display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
              <h2 style={{ fontSize: "18px", flex: 1, display: "flex", alignItems: "center", gap: "6px" }}>{selectedMovie.title}{verifiedCreators[selectedMovie.creator_id] && <VerifiedBadge size={16} />}</h2>
              <button onClick={() => toggleLike(selectedMovie.id)} style={{ padding: "8px 12px", background: likedMovies.includes(selectedMovie.id) ? "var(--red)" : "transparent", color: likedMovies.includes(selectedMovie.id) ? "white" : "var(--text)", border: "1px solid var(--border)", borderRadius: "6px", cursor: "pointer" }}>{likedMovies.includes(selectedMovie.id) ? "❤️" : "🤍"} {likeCounts[selectedMovie.id] || 0}</button>
              <button onClick={() => handleShare(selectedMovie)} style={{ padding: "8px 12px", background: "transparent", color: "var(--text)", border: "1px solid var(--border)", borderRadius: "6px", cursor: "pointer" }}>🔗 Share</button>
              <button onClick={() => handleDownload(selectedMovie)} style={{ padding: "8px 12px", background: "transparent", color: "var(--text)", border: "1px solid var(--border)", borderRadius: "6px", cursor: "pointer" }}>⬇️ Download</button>
              <CastButton videoUrl={`${STREAM_URL}${encodeURIComponent(selectedMovie.videoUrl)}`} />
              <button onClick={() => { showComments === selectedMovie.id ? setShowComments(null) : (setShowComments(selectedMovie.id), fetchComments(selectedMovie.id)); }} style={{ padding: "8px 12px", background: "transparent", color: "var(--text)", border: "1px solid var(--border)", borderRadius: "6px", cursor: "pointer" }}>💬 Comments</button>
              <button onClick={() => setShowTip(!showTip)} style={{ padding: "8px 12px", background: showTip ? "var(--red)" : "transparent", color: showTip ? "white" : "var(--text)", border: "1px solid var(--red)", borderRadius: "6px", cursor: "pointer" }}>💰 Tip Creator</button>
              <button onClick={() => reportMovie(selectedMovie)} style={{ padding: "8px 12px", background: "#ff9800", color: "white", border: "none", borderRadius: "6px", cursor: "pointer" }}>🚨 Report</button>
              {adminKey && <><button onClick={() => approveMovie(selectedMovie.id)} disabled={approveLoading} style={{ padding: "8px 12px", background: "#4caf50", color: "white", border: "none", borderRadius: "6px", cursor: "pointer", opacity: approveLoading ? 0.6 : 1 }}>{approveLoading ? "Approving..." : "✅ Approve"}</button><button onClick={() => handleDelete(selectedMovie.id)} disabled={deleteLoading} style={{ padding: "8px 12px", background: "#f44336", color: "white", border: "none", borderRadius: "6px", cursor: "pointer", opacity: deleteLoading ? 0.6 : 1 }}>{deleteLoading ? "Deleting..." : "🗑️ Delete"}</button></>}
            </div>
            {verifiedCreators[selectedMovie.creator_id] && <div style={{ marginTop: "10px", display: "flex", alignItems: "center", gap: "6px", padding: "8px 12px", background: "var(--bg)", borderRadius: "8px", border: "1px solid var(--border)" }}><VerifiedBadge size={16} /><span style={{ fontSize: "14px", fontWeight: "600", color: "#1DA1F2" }}>{verifiedCreators[selectedMovie.creator_id]}</span><span style={{ fontSize: "12px", color: "#888" }}>· Verified Creator</span></div>}
            <p style={{ marginTop: "8px", fontSize: "14px", color: "#888" }}>{selectedMovie.description}</p>
            <ins className="adsbygoogle" style={{ display: "block", textAlign: "center", marginTop: "12px" }} data-ad-layout="in-article" data-ad-format="fluid" data-ad-client="ca-pub-9990443784312840" data-ad-slot="4823007211"></ins>
            {showTip && (
              <div style={{ marginTop: "16px", background: "var(--card)", borderRadius: "8px", padding: "16px", border: "1px solid var(--border)" }}>
                <h3 style={{ marginBottom: "12px" }}>💰 Tip the Creator</h3>
                <div style={{ display: "flex", gap: "8px", marginBottom: "12px", flexWrap: "wrap" }}>{[200, 500, 1000, 2000].map(amt => <button key={amt} onClick={() => setTipAmount(amt)} style={{ padding: "8px 16px", background: tipAmount === amt ? "var(--red)" : "var(--bg)", color: tipAmount === amt ? "white" : "var(--text)", border: "1px solid var(--border)", borderRadius: "8px", cursor: "pointer", fontWeight: "600" }}>₦{amt}</button>)}</div>
                <button onClick={() => tipCreator(selectedMovie.creator_id, tipAmount, user?.email)} disabled={tipLoading} style={{ width: "100%", padding: "12px", background: "var(--red)", color: "white", border: "none", borderRadius: "8px", cursor: "pointer", fontWeight: "bold", fontSize: "16px", opacity: tipLoading ? 0.6 : 1 }}>{tipLoading ? "Processing..." : `Send ₦${tipAmount} Tip`}</button>
                {!selectedMovie.creator_id && <p style={{ fontSize: "12px", color: "#888", textAlign: "center", marginTop: "8px" }}>This movie has no creator assigned yet.</p>}
              </div>
            )}
            {showComments === selectedMovie.id && (
              <div style={{ marginTop: "16px", background: "var(--card)", borderRadius: "8px", padding: "16px", border: "1px solid var(--border)" }}>
                <h3 style={{ marginBottom: "12px" }}>💬 Comments</h3>
                {user ? <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}><input type="text" placeholder="Write a comment..." value={commentText} onChange={(e) => setCommentText(e.target.value)} style={{ flex: 1, padding: "10px", borderRadius: "6px", border: "1px solid var(--border)", background: "var(--bg)", color: "var(--text)" }} /><button onClick={() => submitComment(selectedMovie.id)} style={{ padding: "10px 16px", background: "var(--red)", color: "white", border: "none", borderRadius: "6px", cursor: "pointer" }}>Post</button></div>
                : <p style={{ fontSize: "13px", color: "#888", marginBottom: "12px" }}>Please login to comment.</p>}
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {(allComments[selectedMovie.id] || []).length === 0 ? <p style={{ fontSize: "13px", color: "#888" }}>No comments yet.</p>
                  : (allComments[selectedMovie.id] || []).map((c, i) => <div key={i} style={{ padding: "10px", background: "var(--bg)", borderRadius: "6px", border: "1px solid var(--border)" }}><div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><span style={{ fontWeight: "600", fontSize: "13px" }}>@{c.username}</span>{adminKey && <button onClick={() => deleteComment(c.id, selectedMovie.id)} style={{ background: "transparent", border: "none", color: "#f44336", cursor: "pointer", fontSize: "12px" }}>🗑️</button>}</div><p style={{ fontSize: "14px", marginTop: "4px" }}>{c.text}</p></div>)}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {showLive && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.9)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", zIndex: 9999, padding: "16px" }}>
          <button onClick={closeLive} style={{ position: "absolute", top: "16px", right: "16px", background: "var(--red)", color: "white", border: "none", borderRadius: "50%", width: "40px", height: "40px", fontSize: "20px", cursor: "pointer" }}>✕</button>
          <div style={{ maxWidth: "800px", width: "100%" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", marginBottom: "16px" }}>
              <h2 style={{ fontSize: "22px" }}>🔴 NaijaFlix Live</h2>
              {isLive ? <span style={{ background: "#e50914", color: "white", padding: "4px 12px", borderRadius: "4px", fontSize: "13px", fontWeight: "700", display: "flex", alignItems: "center", gap: "6px" }}><span style={{ width: "8px", height: "8px", background: "white", borderRadius: "50%", animation: "pulse 1.5s infinite" }} />LIVE</span>
              : <span style={{ background: "#333", color: "#888", padding: "4px 12px", borderRadius: "4px", fontSize: "13px" }}>Offline</span>}
            </div>
            <div style={{ marginBottom: "12px" }}>
              <p style={{ fontSize: "13px", color: "#888", marginBottom: "6px" }}>📺 Low Latency Player (WHEP)</p>
              <video id="whepPlayer" autoPlay playsinline controls style={{ width: "100%", aspectRatio: "16 / 9", background: "#000", borderRadius: "12px" }} />
              <button onClick={whepPlaying ? stopWhepPlayback : startWhepPlayback} style={{ marginTop: "8px", padding: "10px 24px", background: whepPlaying ? "#333" : "var(--red)", color: "white", border: "none", borderRadius: "8px", cursor: "pointer", fontWeight: "600" }}>{whepPlaying ? "⬛ Stop Playback" : "▶ Start Playback"}</button>
            </div>
            <div style={{ position: "relative", width: "100%", aspectRatio: "16 / 9", background: "#000", borderRadius: "12px", overflow: "hidden" }}>
              <iframe src="https://customer-pg1x47f0xvj6x2nq.cloudflarestream.com/991c73f531564f40e85c1eac9349b3bf/iframe" allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;" allowfullscreen="true" style={{ width: "100%", height: "100%", border: "none" }} />
              {!isLive && !whepPlaying && <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "12px", background: "#111", color: "#888", textAlign: "center" }}><h3 style={{ color: "white" }}>Stream has not started</h3><p style={{ fontSize: "14px" }}>The broadcaster is currently offline</p><button onClick={() => setShowGoLive(!showGoLive)} style={{ background: "var(--red)", color: "white", border: "none", padding: "12px 32px", borderRadius: "8px", fontSize: "16px", fontWeight: "700", cursor: "pointer" }}>Go Live</button></div>}
            </div>
            {isLive && <button onClick={endLive} disabled={endingLive} style={{ marginTop: "16px", width: "100%", padding: "14px", background: "#333", color: "white", border: "none", borderRadius: "8px", fontSize: "16px", fontWeight: "700", cursor: "pointer" }}>{endingLive ? "Ending..." : "⏹ End Live"}</button>}
            {showGoLive && !isLive && (
              <div style={{ marginTop: "16px", background: "var(--card)", borderRadius: "12px", padding: "20px", border: "1px solid var(--border)" }}>
                <div style={{ display: "flex", gap: "8px", marginBottom: "16px" }}>
                  <button onClick={() => setStreamingMode("webcam")} style={{ flex: 1, padding: "12px", background: streamingMode === "webcam" ? "var(--red)" : "var(--bg)", color: streamingMode === "webcam" ? "white" : "var(--text)", border: "1px solid var(--border)", borderRadius: "8px", cursor: "pointer", fontWeight: "600" }}>📷 Webcam</button>
                  <button onClick={() => setStreamingMode("rtmps")} style={{ flex: 1, padding: "12px", background: streamingMode === "rtmps" ? "var(--red)" : "var(--bg)", color: streamingMode === "rtmps" ? "white" : "var(--text)", border: "1px solid var(--border)", borderRadius: "8px", cursor: "pointer", fontWeight: "600" }}>📱 Phone / OBS</button>
                </div>
                {streamingMode === "webcam" && (
                  <div>
                    {!webcamReady && !whipStreaming && <button onClick={startWebcam} style={{ width: "100%", padding: "14px", background: "var(--red)", color: "white", border: "none", borderRadius: "8px", fontSize: "16px", fontWeight: "700", cursor: "pointer", marginBottom: "12px" }}>📷 Go Live from Webcam</button>}
                    {webcamReady && !whipStreaming && <><video autoPlay muted playsinline ref={webcamVideoRef} style={{ width: "100%", borderRadius: "8px", marginBottom: "12px" }} /><button onClick={startWhipStreaming} style={{ width: "100%", padding: "14px", background: "#e3342f", color: "white", border: "none", borderRadius: "8px", fontSize: "16px", fontWeight: "700", cursor: "pointer", marginBottom: "12px" }}>🔴 Start Streaming</button></>}
                    {whipStreaming && <button onClick={stopWhipStreaming} style={{ width: "100%", padding: "14px", background: "#333", color: "white", border: "none", borderRadius: "8px", fontSize: "16px", fontWeight: "700", cursor: "pointer", marginBottom: "12px" }}>⬛ Stop Streaming</button>}
                    {webcamStatus && <p style={{ fontSize: "14px", color: webcamStatus.includes("LIVE") ? "#e50914" : webcamStatus.includes("❌") ? "#f44336" : "#888", textAlign: "center", padding: "10px", background: "var(--bg)", borderRadius: "8px" }}>{webcamStatus}</p>}
                    <p style={{ fontSize: "12px", color: "#888", textAlign: "center", marginTop: "8px" }}>Webcam streaming uses WHIP/WebRTC for sub-second latency.</p>
                  </div>
                )}
                {streamingMode === "rtmps" && (
                  <div>
                    <h3 style={{ marginBottom: "12px" }}>📱 Phone Streaming Setup</h3>
                    <div style={{ marginBottom: "12px" }}><p style={{ fontSize: "13px", color: "#888", marginBottom: "4px" }}>RTMPS URL (Server)</p><div style={{ display: "flex", gap: "8px" }}><input type="text" value="rtmps://live.cloudflare.com:443/live/" readOnly style={{ flex: 1, background: "var(--bg)", border: "1px solid var(--border)", color: "var(--text)", padding: "10px", borderRadius: "6px", fontFamily: "monospace" }} /><button onClick={() => { navigator.clipboard.writeText("rtmps://live.cloudflare.com:443/live/"); alert("Copied!"); }} style={{ padding: "10px 14px", background: "var(--bg)", color: "var(--text)", border: "1px solid var(--border)", borderRadius: "6px", cursor: "pointer" }}>Copy</button></div></div>
                    <div style={{ marginBottom: "12px" }}><p style={{ fontSize: "13px", color: "#888", marginBottom: "4px" }}>Stream Key</p><div style={{ display: "flex", gap: "8px" }}><input type="text" value={STREAM_KEY} readOnly style={{ flex: 1, background: "var(--bg)", border: "1px solid var(--border)", color: "var(--text)", padding: "10px", borderRadius: "6px", fontFamily: "monospace" }} /><button onClick={() => { navigator.clipboard.writeText(STREAM_KEY); alert("Copied!"); }} style={{ padding: "10px 14px", background: "var(--bg)", color: "var(--text)", border: "1px solid var(--border)", borderRadius: "6px", cursor: "pointer" }}>Copy</button></div></div>
                    <div style={{ fontSize: "13px", color: "#888", lineHeight: 1.6, padding: "12px", background: "var(--bg)", borderRadius: "8px" }}><strong>How to go live:</strong><br />1. Install Larix Broadcaster (iOS / Android)<br />2. Open app → Settings → Destinations → Add<br />3. Choose <strong>Custom RTMPS</strong><br />4. Paste the URL and Stream Key above<br />5. Press the <strong>red circle</strong> to start broadcasting<br />6. Your stream appears here automatically</div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
      
import React, { useState, useEffect, useRef, useMemo } from 'react';
import R2Uploader from './components/R2Uploader';
import CastButton from './components/CastButton';
import Settings from './components/Settings';
import axios from 'axios';
import Help from './components/Help';
import { downloadVideo, isVideoCached, deleteCachedVideo } from "./offline-video";

const API_URL = import.meta.env.VITE_API_URL || "https://moviebox-backend.umoruanthony345.workers.dev";
const TIPS_API = "https://naijaflix-tips.umoruanthony345.workers.dev";
const STREAM_URL = "https://moviebox-stream.umoruanthony345.workers.dev/video?url=";
const AUTH_API = "https://auth.naijaflix.site";
const LIVE_API = "https://live.naijaflix.site";
const PRIVACY_URL = "https://privacy.naijaflix.site";
const FORGOT_PASSWORD_API = "https://forget-password.umoruanthony345.workers.dev";
const RESET_PASSWORD_API = "https://reset-password.umoruanthony345.workers.dev";
const BULK_EMAIL_API = "https://naijaflix-bulk-email.umoruanthony345.workers.dev";
const WHIP_URL = "https://customer-pg1x47f0xvj6x2nq.cloudflarestream.com/51534f84262cf67b632d98eef6f59156k991c73f531564f40e85c1eac9349b3bf/webRTC/publish";
const WHEP_URL = "https://customer-pg1x47f0xvj6x2nq.cloudflarestream.com/991c73f531564f40e85c1eac9349b3bf/webRTC/play";
const CHAT_WS = "wss://live.chat.naijaflix.site";
const STREAM_KEY = "f382843e655c02886057a24ad720ed15k9bb932801d0107012c9386c8a462b6a7";

const getToken = () => localStorage.getItem("naijaflix_token");

class ErrorBoundary extends React.Component {
  state = { hasError: false };
  static getDerivedStateFromError() { return { hasError: true }; }
  componentDidCatch(error, info) { console.error("App error:", error, info); }
  render() {
    return this.state.hasError
      ? <div style={{ padding: 40, textAlign: 'center' }}><h2>Something went wrong.</h2><button onClick={() => window.location.reload()}>Reload</button></div>
      : this.props.children;
  }
}

const VerifiedBadge = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ flexShrink: "0", display: "inline-block", verticalAlign: "middle" }}>
    <path d="M22.5 12.5c0-1.58-.875-2.95-2.148-3.6.154-.435.238-.905.238-1.4 0-2.21-1.71-3.998-3.818-3.998-.47 0-.92.084-1.336.25C14.818 2.415 13.51 1.5 12 1.5s-2.816.917-3.437 2.25c-.415-.165-.866-.25-1.336-.25-2.11 0-3.818 1.79-3.818 4 0 .494.083.964.237 1.4-1.272.65-2.147 2.018-2.147 3.6 0 1.495.782 2.798 1.942 3.486-.02.17-.032.34-.032.514 0 2.21 1.71 3.998 3.818 3.998.47 0 .92-.086 1.335-.25.62 1.334 1.926 2.25 3.437 2.25 1.512 0 2.818-.916 3.437-2.25.415.163.865.248 1.336.248 2.11 0 3.818-1.787 3.818-3.998 0-.174-.012-.344-.033-.514 1.16-.688 1.943-1.99 1.943-3.484zm-6.616-3.334l-4.334 6.5c-.145.217-.382.334-.625.334-.143 0-.288-.04-.416-.126l-.115-.094-2.415-2.415c-.293-.293-.293-.768 0-1.06s.768-.294 1.06 0l1.77 1.767 3.825-5.74c.23-.345.696-.436 1.04-.207.346.23.44.696.21 1.04z" fill="#1DA1F2"/>
  </svg>
);

const getPrivateRoom = (userA, userB) => "private_" + [userA, userB].sort().join("_");

function App() {
  const [movies, setMovies] = useState([]);
  const [requests, setRequests] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [mood, setMood] = useState("");
  const [dark, setDark] = useState(localStorage.getItem("theme") === "dark");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [showRequests, setShowRequests] = useState(false);
  const [reqTitle, setReqTitle] = useState("");
  const [reqCategory, setReqCategory] = useState("Nollywood");
  const [reqDesc, setReqDesc] = useState("");
  const [continueWatching, setContinueWatching] = useState([]);
  const [trendingMovies, setTrendingMovies] = useState([]);

  const [user, setUser] = useState(null);
  const [showAuth, setShowAuth] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const [authUsername, setAuthUsername] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [profilePic, setProfilePic] = useState("");

  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotMessage, setForgotMessage] = useState("");
  const [forgotError, setForgotError] = useState("");
  const [showResetPassword, setShowResetPassword] = useState(false);

  const [adminKey, setAdminKey] = useState(localStorage.getItem("adminKey") || "");
  const [showAdminSetup, setShowAdminSetup] = useState(false);
  const [adminKeyInput, setAdminKeyInput] = useState("");

  const [likedMovies, setLikedMovies] = useState(JSON.parse(localStorage.getItem("likedMovies") || "[]"));
  const [showComments, setShowComments] = useState(null);
  const [commentText, setCommentText] = useState("");
  const [allComments, setAllComments] = useState({});
  const [likeCounts, setLikeCounts] = useState({});

  const [selectedMovie, setSelectedMovie] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [appSettings, setAppSettings] = useState(JSON.parse(localStorage.getItem("appSettings") || '{"notifications":false,"pidgin":false,"familyMode":false,"bgDownload":true,"miniplayer":true}'));

  const [showTip, setShowTip] = useState(false);
  const [tipAmount, setTipAmount] = useState(500);
  const [tipLoading, setTipLoading] = useState(false);
  const [showCreatorDashboard, setShowCreatorDashboard] = useState(false);
  const [creatorDashboard, setCreatorDashboard] = useState(null);
  const [creatorId, setCreatorId] = useState("");
  const [showCreatorSignup, setShowCreatorSignup] = useState(false);
  const [creatorName, setCreatorName] = useState("");
  const [creatorEmail, setCreatorEmail] = useState("");
  const [creatorAccountNumber, setCreatorAccountNumber] = useState("");
  const [creatorBankCode, setCreatorBankCode] = useState("");
  const [banks, setBanks] = useState([]);
  const [verifiedCreators, setVerifiedCreators] = useState({});
  const [showProfile, setShowProfile] = useState(false);
  const [viewedUser, setViewedUser] = useState(null);
  const [isVerifiedCreator, setIsVerifiedCreator] = useState(false);
  const [registerLoading, setRegisterLoading] = useState(false);
  const [payoutLoading, setPayoutLoading] = useState(false);
  const [approveLoading, setApproveLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const [showLive, setShowLive] = useState(false);
  const [isLive, setIsLive] = useState(false);
  const [showGoLive, setShowGoLive] = useState(false);
  const [endingLive, setEndingLive] = useState(false);

  const [streamingMode, setStreamingMode] = useState("webcam");
  const [whipStreaming, setWhipStreaming] = useState(false);
  const [whepPlaying, setWhepPlaying] = useState(false);
  const [webcamStatus, setWebcamStatus] = useState("");
  const [webcamReady, setWebcamReady] = useState(false);
  const broadcastPcRef = useRef(null);
  const playbackPcRef = useRef(null);
  const webcamStreamRef = useRef(null);
  const webcamVideoRef = useRef(null);
  const broadcastSessionRef = useRef(null);
  const playbackSessionRef = useRef(null);
  const lastSaveRef = useRef(0);

  const [showChat, setShowChat] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [onlineCount, setOnlineCount] = useState(0);
  const [chatConnected, setChatConnected] = useState(false);
  const chatWsRef = useRef(null);
  const reconnectTimerRef = useRef(null);
  const reconnectAttemptsRef = useRef(0);
  const shouldReconnectRef = useRef(true);
  const chatMessagesRef = useRef(null);
  const heartbeatRef = useRef(null);
  const lastReceivedRef = useRef(Date.now());

  // PRIVATE 1-ON-1 CHAT STATE
  const [showPrivateChat, setShowPrivateChat] = useState(false);
  const [privateChatUser, setPrivateChatUser] = useState(null);
  const [privateMessages, setPrivateMessages] = useState([]);
  const [privateInput, setPrivateInput] = useState("");
  const [privateConnected, setPrivateConnected] = useState(false);
  const privateWsRef = useRef(null);
  const privateMessagesRef = useRef(null);
  const privateHeartbeatRef = useRef(null);
  const privateLastReceivedRef = useRef(Date.now());
  const privateReconnectTimerRef = useRef(null);
  const privateShouldReconnectRef = useRef(false);
  const privateReconnectAttemptsRef = useRef(0);

  // BLOCK / COPY STATE
  const [blockedUsers, setBlockedUsers] = useState([]);
  const [showBlockConfirm, setShowBlockConfirm] = useState(false);
  const [copiedMsgId, setCopiedMsgId] = useState(null);

  // VOICENOTE STATE
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [voiceNoteSending, setVoiceNoteSending] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordingStreamRef = useRef(null);
  const recordingTimerRef = useRef(null);
  const playingVoiceId = useRef(null);
  const [playingId, setPlayingId] = useState(null);

  const categories = ["All", "Nollywood", "Church Program", "Comedy", "Music Video", "Shorts", "Drama", "Action", "coming soon"];
  const moods = [
    { emoji: "😂", label: "Laugh", cats: ["Comedy"] },
    { emoji: "🙏", label: "Spiritual", cats: ["Church Program"] },
    { emoji: "😢", label: "Emotional", cats: ["Drama"] },
    { emoji: "🎤", label: "Vibes", cats: ["Music Video"] },
    { emoji: "🔥", label: "Thrill", cats: ["Action", "Drama"] },
    { emoji: "📱", label: "Quick", cats: ["Shorts"] },
  ];

  useEffect(() => {
    const token = getToken();
    if (!token) return;
    fetch(`${AUTH_API}/me`, { headers: { "Authorization": `Bearer ${token}` } })
      .then(res => {
        if (res.status === 401) { localStorage.removeItem("naijaflix_token"); setUser(null); setProfilePic(""); setCreatorId(""); return null; }
        return res.json();
      })
      .then(data => { if (data && data.user) { setUser(data.user); if (data.user.profilePic) setProfilePic(data.user.profilePic); if (data.user.creatorId) setCreatorId(data.user.creatorId); } })
      .catch(err => console.error("Auth check error:", err));
  }, []);

  useEffect(() => {
    if (dark) { document.documentElement.classList.add("dark"); localStorage.setItem("theme", "dark"); }
    else { document.documentElement.classList.remove("dark"); localStorage.setItem("theme", "light"); }
  }, [dark]);

  useEffect(() => { setContinueWatching(JSON.parse(localStorage.getItem("continueWatching") || "[]")); }, []);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === "likedMovies") setLikedMovies(JSON.parse(e.newValue || "[]"));
      else if (e.key === "continueWatching") setContinueWatching(JSON.parse(e.newValue || "[]"));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => { if (creatorId && !creatorDashboard) fetchDashboard(creatorId); }, [creatorId]);

  useEffect(() => {
    if (!showLive) return;
    const checkLive = async () => { try { const res = await fetch(`${LIVE_API}/api/live-status`); const data = await res.json(); setIsLive(data.live); } catch {} };
    checkLive();
    const interval = setInterval(checkLive, 15000);
    return () => clearInterval(interval);
  }, [showLive]);

  useEffect(() => { if (!showLive) { cleanupWebcam(); stopWhepPlayback(); } }, [showLive]);

  useEffect(() => { if (chatMessagesRef.current) chatMessagesRef.current.scrollTop = chatMessagesRef.current.scrollHeight; }, [chatMessages]);

  useEffect(() => { if (privateMessagesRef.current) privateMessagesRef.current.scrollTop = privateMessagesRef.current.scrollHeight; }, [privateMessages]);

  useEffect(() => {
    return () => {
      shouldReconnectRef.current = false;
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      if (heartbeatRef.current) clearInterval(heartbeatRef.current);
      if (chatWsRef.current) { try { chatWsRef.current.close(); } catch (e) {} chatWsRef.current = null; }
      disconnectPrivateChat();
      cleanupRecording();
    };
  }, []);

  useEffect(() => {
    if (!document.querySelector('script[src*="adsbygoogle"]')) {
      const script = document.createElement("script");
      script.async = true;
      script.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9990443784312840";
      script.crossOrigin = "anonymous";
      document.head.appendChild(script);
    }
  }, []);

  useEffect(() => {
    if (selectedMovie) { requestAnimationFrame(() => { const ins = document.querySelector('ins.adsbygoogle'); if (ins) { try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {} } }); }
  }, [selectedMovie]);

  // Monetag — load the SDK once, when a video is opened
  useEffect(() => {
    if (!selectedMovie) return;
    if (document.querySelector('script[src*="nap5k.com/tag.min.js"]')) return;
    const s = document.createElement("script");
    s.dataset.zone = "12302825";
    s.src = "https://nap5k.com/tag.min.js";
    s.async = true;
    document.body.appendChild(s);
  }, [selectedMovie]);

  useEffect(() => { if (webcamVideoRef.current && webcamStreamRef.current) webcamVideoRef.current.srcObject = webcamStreamRef.current; }, [webcamReady]);

  const cleanupWebcam = () => {
    if (broadcastSessionRef.current) { try { fetch(broadcastSessionRef.current, { method: "DELETE" }); } catch(e) {} broadcastSessionRef.current = null; }
    if (broadcastPcRef.current) { broadcastPcRef.current.close(); broadcastPcRef.current = null; }
    if (webcamStreamRef.current) { webcamStreamRef.current.getTracks().forEach(t => t.stop()); webcamStreamRef.current = null; }
    setWhipStreaming(false); setWebcamReady(false); setWebcamStatus("");
  };

  const negotiate = async (pc, url) => {
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    await new Promise(resolve => {
      if (pc.iceGatheringState === 'complete') { resolve(); return; }
      const handler = () => { if (pc.iceGatheringState === 'complete') { pc.removeEventListener('icegatheringstatechange', handler); resolve(); } };
      pc.addEventListener('icegatheringstatechange', handler);
      setTimeout(() => { pc.removeEventListener('icegatheringstatechange', handler); resolve(); }, 3000);
    });
    const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/sdp" }, body: pc.localDescription.sdp });
    if (!response.ok) { const errText = await response.text().catch(() => ''); throw new Error('WHIP/WHEP request failed: ' + response.status + ' ' + errText); }
    const answer = await response.text();
    await pc.setRemoteDescription({ type: "answer", sdp: answer });
    const location = response.headers.get("Location");
    if (location) return new URL(location, url).toString();
    return null;
  };

  const startWebcam = async () => {
    try { webcamStreamRef.current = await navigator.mediaDevices.getUserMedia({ video: true, audio: true }); setWebcamReady(true); setWebcamStatus("✅ Camera connected! Click Start Streaming to go live."); }
    catch (err) { setWebcamStatus("❌ Camera access denied: " + err.message); }
  };

  const startWhipStreaming = async () => {
    if (!webcamStreamRef.current) return;
    try {
      setWebcamStatus("🔄 Connecting to Cloudflare Stream via WHIP...");
      broadcastPcRef.current = new RTCPeerConnection();
      webcamStreamRef.current.getTracks().forEach(track => { broadcastPcRef.current.addTransceiver(track, { direction: "sendonly" }); });
      broadcastSessionRef.current = await negotiate(broadcastPcRef.current, WHIP_URL);
      try { await fetch(`${LIVE_API}/api/go-live`, { method: "POST" }); } catch(e) {}
      setWhipStreaming(true); setIsLive(true); setWebcamStatus("🔴 LIVE! Viewers can now watch.");
    } catch (err) { setWebcamStatus("❌ Failed to start: " + err.message); console.error('WHIP error:', err); }
  };

  const stopWhipStreaming = async () => {
    if (broadcastSessionRef.current) { try { await fetch(broadcastSessionRef.current, { method: "DELETE" }); } catch(e) {} broadcastSessionRef.current = null; }
    if (broadcastPcRef.current) { broadcastPcRef.current.close(); broadcastPcRef.current = null; }
    if (webcamStreamRef.current) { webcamStreamRef.current.getTracks().forEach(t => t.stop()); webcamStreamRef.current = null; }
    try { await fetch(`${LIVE_API}/api/end-live`, { method: "POST" }); } catch(e) {}
    setWhipStreaming(false); setWebcamReady(false); setIsLive(false); setWebcamStatus("⬛ Stream ended.");
  };

  const startWhepPlayback = async () => {
    try {
      playbackPcRef.current = new RTCPeerConnection();
      playbackPcRef.current.addTransceiver("video", { direction: "recvonly" });
      playbackPcRef.current.addTransceiver("audio", { direction: "recvonly" });
      const stream = new MediaStream();
      const videoEl = document.getElementById('whepPlayer');
      if (videoEl) { videoEl.srcObject = stream; playbackPcRef.current.ontrack = (event) => stream.addTrack(event.track); }
      playbackSessionRef.current = await negotiate(playbackPcRef.current, WHEP_URL);
      setWhepPlaying(true);
    } catch (err) { console.error('WHEP error:', err); }
  };

  const stopWhepPlayback = async () => {
    if (playbackSessionRef.current) { try { await fetch(playbackSessionRef.current, { method: "DELETE" }); } catch(e) {} playbackSessionRef.current = null; }
    if (playbackPcRef.current) { playbackPcRef.current.close(); playbackPcRef.current = null; }
    setWhepPlaying(false);
  };

  const closeLive = async () => { cleanupWebcam(); await stopWhepPlayback(); setShowLive(false); setShowGoLive(false); };

  // CHAT FUNCTIONS
  const connectChat = () => {
    if (chatWsRef.current && chatWsRef.current.readyState === WebSocket.OPEN) return;
    shouldReconnectRef.current = true; reconnectAttemptsRef.current = 0; doConnect();
  };

  const doConnect = () => {
    if (!shouldReconnectRef.current) return;
    if (chatWsRef.current) { try { chatWsRef.current.close(); } catch (e) {} chatWsRef.current = null; }
    if (heartbeatRef.current) { clearInterval(heartbeatRef.current); heartbeatRef.current = null; }
    const ws = new WebSocket(`${CHAT_WS}?room=global`);
    chatWsRef.current = ws;
    ws.onopen = () => {
      reconnectAttemptsRef.current = 0; setChatConnected(true); lastReceivedRef.current = Date.now();
      heartbeatRef.current = setInterval(() => {
        if (chatWsRef.current && chatWsRef.current.readyState === WebSocket.OPEN) {
          if (Date.now() - lastReceivedRef.current > 60000) { try { chatWsRef.current.close(); } catch (e) {} return; }
          try { chatWsRef.current.send(JSON.stringify({ type: "ping" })); } catch (e) {}
        }
      }, 25000);
    };
    ws.onmessage = (event) => {
      lastReceivedRef.current = Date.now();
      if (event.data instanceof Blob) { const reader = new FileReader(); reader.onload = () => {}; reader.readAsDataURL(event.data); return; }
      try {
        const data = JSON.parse(event.data);
        if (data.type === "history") setChatMessages(data.messages);
        else if (data.type === "message" || data.type === "voice") setChatMessages((prev) => { if (data.message && data.message.id && prev.some(m => m.id === data.message.id)) return prev; return [...prev, data.message]; });
        else if (data.type === "count") setOnlineCount(data.count);
        else if (data.type === "delete") setChatMessages((prev) => prev.filter((m) => m.id !== data.messageId));
      } catch (e) {}
    };
    ws.onclose = () => {
      chatWsRef.current = null; setChatConnected(false);
      if (heartbeatRef.current) { clearInterval(heartbeatRef.current); heartbeatRef.current = null; }
      if (shouldReconnectRef.current && reconnectAttemptsRef.current < 10) {
        const delay = Math.min(1000 * Math.pow(2, reconnectAttemptsRef.current), 30000);
        reconnectAttemptsRef.current++;
        reconnectTimerRef.current = setTimeout(doConnect, delay);
      }
    };
    ws.onerror = () => { setChatConnected(false); };
  };

  const disconnectChat = () => {
    shouldReconnectRef.current = false;
    if (reconnectTimerRef.current) { clearTimeout(reconnectTimerRef.current); reconnectTimerRef.current = null; }
    if (heartbeatRef.current) { clearInterval(heartbeatRef.current); heartbeatRef.current = null; }
    if (chatWsRef.current) { chatWsRef.current.close(); chatWsRef.current = null; }
    setChatMessages([]); setOnlineCount(0); setChatConnected(false); cleanupRecording();
  };

  const sendChatMessage = () => {
    if (!chatInput.trim()) return;
    if (!user) return alert("Please login to chat");
    if (!chatWsRef.current || chatWsRef.current.readyState !== WebSocket.OPEN) {
      if (chatWsRef.current && chatWsRef.current.readyState === WebSocket.CONNECTING) alert("⏳ Still connecting... please wait a moment.");
      else { alert("⚠️ Chat disconnected. Reconnecting..."); connectChat(); }
      return;
    }
    chatWsRef.current.send(JSON.stringify({ type: "message", username: user.username, text: chatInput.trim(), avatar: profilePic || "" }));
    setChatInput("");
  };

  const deleteChatMessage = (msgId) => {
    if (!msgId) return;
    if (!user) return alert("Please login to delete messages");
    if (!chatWsRef.current || chatWsRef.current.readyState !== WebSocket.OPEN) { alert("⚠️ Chat not connected."); return; }
    chatWsRef.current.send(JSON.stringify({ type: "delete", messageId: msgId, username: user.username, isAdmin: !!adminKey }));
    setChatMessages((prev) => prev.filter((m) => m.id !== msgId));
  };

  // VIEW USER PROFILE (tap an avatar in chat)
  const viewUserProfile = (username, avatar) => {
    if (!username) return;
    if (user && username === user.username) { setShowProfile(true); return; }
    setViewedUser({ username, avatar: avatar || "" });
  };

  // PRIVATE 1-ON-1 CHAT FUNCTIONS
  const openPrivateChat = async (targetUser) => {
    if (!user) return alert("Please login to start a private chat");
    if (!targetUser || !targetUser.username) return;
    if (targetUser.username === user.username) return;

    // Check block status before opening
    const blockStatus = await checkBlockStatus(targetUser.username);
    if (blockStatus.anyBlocked) {
      if (blockStatus.aBlockedB) {
        alert(`🚫 You blocked @${targetUser.username}. Unblock them first to chat.`);
      } else {
        alert(`🚫 @${targetUser.username} has blocked you.`);
      }
      return;
    }

    setPrivateChatUser(targetUser);
    setPrivateMessages([]);
    setPrivateInput("");
    setShowPrivateChat(true);
    connectPrivateChat();
  };

  const connectPrivateChat = () => {
    if (!user || !privateChatUser) return;
    const room = getPrivateRoom(user.username, privateChatUser.username);
    if (privateWsRef.current) { try { privateWsRef.current.close(); } catch (e) {} privateWsRef.current = null; }
    if (privateHeartbeatRef.current) { clearInterval(privateHeartbeatRef.current); privateHeartbeatRef.current = null; }
    privateShouldReconnectRef.current = true; privateReconnectAttemptsRef.current = 0; doConnectPrivate(room);
  };

  const doConnectPrivate = (room) => {
    if (!privateShouldReconnectRef.current) return;
    if (privateWsRef.current) { try { privateWsRef.current.close(); } catch (e) {} privateWsRef.current = null; }
    if (privateHeartbeatRef.current) { clearInterval(privateHeartbeatRef.current); privateHeartbeatRef.current = null; }
    const ws = new WebSocket(`${CHAT_WS}?room=${encodeURIComponent(room)}&user=${encodeURIComponent(user.username)}`);
    privateWsRef.current = ws;
    ws.onopen = () => {
      privateReconnectAttemptsRef.current = 0;
      setPrivateConnected(true);
      privateLastReceivedRef.current = Date.now();
      try {
        ws.send(JSON.stringify({ type: "private_join", username: user.username, avatar: profilePic || "", targetUser: privateChatUser.username }));
        ws.send(JSON.stringify({ type: "get_blocked", username: user.username }));
      } catch (e) {}
      privateHeartbeatRef.current = setInterval(() => {
        if (privateWsRef.current && privateWsRef.current.readyState === WebSocket.OPEN) {
          if (Date.now() - privateLastReceivedRef.current > 60000) { try { privateWsRef.current.close(); } catch (e) {} return; }
          try { privateWsRef.current.send(JSON.stringify({ type: "ping" })); } catch (e) {}
        }
      }, 25000);
    };
    ws.onmessage = (event) => {
      privateLastReceivedRef.current = Date.now();
      try {
        const data = JSON.parse(event.data);
        if (data.type === "history") setPrivateMessages(data.messages || []);
        else if (data.type === "message" || data.type === "private_message" || data.type === "voice" || data.type === "private_voice")
          setPrivateMessages((prev) => { if (data.message && data.message.id && prev.some(m => m.id === data.message.id)) return prev; return [...prev, data.message]; });
        else if (data.type === "delete") setPrivateMessages((prev) => prev.filter((m) => m.id !== data.messageId));
        else if (data.type === "blocked_list") setBlockedUsers(data.blocked || []);
        else if (data.type === "block_success") setBlockedUsers(prev => [...prev, data.blockedUser]);
        else if (data.type === "unblock_success") setBlockedUsers(prev => prev.filter(u => u !== data.blockedUser));
        else if (data.type === "blocked") {
          alert(data.message || "You cannot chat with this user.");
          closePrivateChat();
        }
        else if (data.type === "error") {
          alert("⚠️ " + data.message);
        }
      } catch (e) {}
    };
    ws.onclose = () => {
      privateWsRef.current = null;
      setPrivateConnected(false);
      if (privateHeartbeatRef.current) { clearInterval(privateHeartbeatRef.current); privateHeartbeatRef.current = null; }
      if (privateShouldReconnectRef.current && privateReconnectAttemptsRef.current < 10) {
        const delay = Math.min(1000 * Math.pow(2, privateReconnectAttemptsRef.current), 30000);
        privateReconnectAttemptsRef.current++;
        privateReconnectTimerRef.current = setTimeout(() => doConnectPrivate(room), delay);
      }
    };
    ws.onerror = () => { setPrivateConnected(false); };
  };
  const sendPrivateMessage = () => {
    if (!privateInput.trim()) return;
    if (!user || !privateChatUser) return;
    if (!privateWsRef.current || privateWsRef.current.readyState !== WebSocket.OPEN) {
      if (privateWsRef.current && privateWsRef.current.readyState === WebSocket.CONNECTING) alert("⏳ Still connecting...");
      else { alert("⚠️ Private chat disconnected. Reconnecting..."); connectPrivateChat(); }
      return;
    }
    privateWsRef.current.send(JSON.stringify({ type: "private_message", username: user.username, text: privateInput.trim(), avatar: profilePic || "", targetUser: privateChatUser.username }));
    setPrivateInput("");
  };

  const sendPrivateVoiceNote = async () => {
    if (!user) return alert("Please login to send voice notes");
    if (!privateWsRef.current || privateWsRef.current.readyState !== WebSocket.OPEN) { alert("⚠️ Private chat not connected."); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks = [];
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus") ? "audio/webm;codecs=opus" : MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "";
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      let duration = 0;
      const timer = setInterval(() => { duration++; if (duration >= 60 && recorder.state === "recording") recorder.stop(); }, 1000);
      recorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunks.push(e.data); };
      recorder.onstop = () => {
        clearInterval(timer); stream.getTracks().forEach(t => t.stop());
        const blob = new Blob(chunks, { type: mimeType || "audio/webm" });
        if (blob.size > 1.5 * 1024 * 1024) { alert("❌ Voice note too long (max ~1.5MB)."); return; }
        const reader = new FileReader();
        reader.onloadend = () => {
          if (privateWsRef.current && privateWsRef.current.readyState === WebSocket.OPEN)
            privateWsRef.current.send(JSON.stringify({ type: "private_voice", username: user.username, avatar: profilePic || "", audio: reader.result, duration, mimeType: mimeType || "audio/webm", targetUser: privateChatUser.username }));
          else alert("⚠️ Disconnected. Voice note not sent.");
        };
        reader.readAsDataURL(blob);
      };
      recorder.start();
    } catch (err) { alert("❌ Mic access denied: " + err.message); }
  };

  // SEND AUDIO FILE (mp3, wav, ogg, m4a, etc.) IN PRIVATE CHAT
  const sendPrivateAudioFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!user) return alert("Please login to send audio files");
    if (!privateWsRef.current || privateWsRef.current.readyState !== WebSocket.OPEN) { alert("⚠️ Private chat not connected."); e.target.value = ""; return; }
    if (!file.type.startsWith("audio/")) { alert("❌ Please select an audio file (MP3, WAV, OGG, M4A, etc.)"); e.target.value = ""; return; }
    if (file.size > 5 * 1024 * 1024) { alert("❌ Audio file too large (max 5MB)."); e.target.value = ""; return; }
    const fileName = file.name.length > 30 ? file.name.substring(0, 27) + "..." : file.name;
    const reader = new FileReader();
    reader.onloadend = () => {
      if (privateWsRef.current && privateWsRef.current.readyState === WebSocket.OPEN) {
        privateWsRef.current.send(JSON.stringify({
          type: "private_voice",
          username: user.username,
          avatar: profilePic || "",
          audio: reader.result,
          duration: 0,
          mimeType: file.type || "audio/mpeg",
          fileName: fileName,
          isFile: true,
          targetUser: privateChatUser.username
        }));
      } else { alert("⚠️ Disconnected. Audio file not sent."); }
    };
    reader.onerror = () => { alert("❌ Failed to read audio file."); };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const disconnectPrivateChat = () => {
    privateShouldReconnectRef.current = false;
    if (privateReconnectTimerRef.current) { clearTimeout(privateReconnectTimerRef.current); privateReconnectTimerRef.current = null; }
    if (privateHeartbeatRef.current) { clearInterval(privateHeartbeatRef.current); privateHeartbeatRef.current = null; }
    if (privateWsRef.current) { try { privateWsRef.current.close(); } catch (e) {} privateWsRef.current = null; }
    setPrivateConnected(false);
  };

  const closePrivateChat = () => { disconnectPrivateChat(); setShowPrivateChat(false); setPrivateChatUser(null); setPrivateMessages([]); setPrivateInput(""); setShowBlockConfirm(false); };

  // BLOCK USER
  const blockUser = () => {
    if (!user || !privateChatUser) return;
    if (!privateWsRef.current || privateWsRef.current.readyState !== WebSocket.OPEN) return;
    privateWsRef.current.send(JSON.stringify({
      type: "block",
      username: user.username,
      blockedUser: privateChatUser.username
    }));
    setBlockedUsers(prev => [...prev, privateChatUser.username.toLowerCase()]);
    setShowBlockConfirm(false);
    alert(`🚫 Blocked @${privateChatUser.username}`);
    closePrivateChat();
  };

  // UNBLOCK USER
  const unblockUser = (targetUsername) => {
    if (!user || !privateWsRef.current || privateWsRef.current.readyState !== WebSocket.OPEN) return;
    privateWsRef.current.send(JSON.stringify({
      type: "unblock",
      username: user.username,
      blockedUser: targetUsername
    }));
    setBlockedUsers(prev => prev.filter(u => u !== targetUsername.toLowerCase()));
    alert(`✅ Unblocked @${targetUsername}`);
  };

  // CHECK BLOCK STATUS before opening private chat
  const checkBlockStatus = async (targetUsername) => {
    if (!user) return { anyBlocked: false };
    try {
      const res = await fetch(`${CHAT_WS.replace('wss', 'https')}/block-status?a=${encodeURIComponent(user.username)}&b=${encodeURIComponent(targetUsername)}`);
      const data = await res.json();
      return data;
    } catch { return { anyBlocked: false }; }
  };

  // COPY MESSAGE
  const copyMessage = async (msg) => {
    const text = msg.text || (msg.isFile ? `📎 ${msg.fileName || 'Audio file'}` : '');
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMsgId(msg.id);
      setTimeout(() => setCopiedMsgId(null), 2000);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopiedMsgId(msg.id);
      setTimeout(() => setCopiedMsgId(null), 2000);
    }
  };

  // VOICENOTE FUNCTIONS
  const cleanupRecording = () => {
    if (recordingTimerRef.current) { clearInterval(recordingTimerRef.current); recordingTimerRef.current = null; }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") { try { mediaRecorderRef.current.stop(); } catch (e) {} }
    mediaRecorderRef.current = null;
    if (recordingStreamRef.current) { recordingStreamRef.current.getTracks().forEach(t => t.stop()); recordingStreamRef.current = null; }
    audioChunksRef.current = []; setRecordingTime(0); setIsRecording(false);
  };

  const startVoiceNote = async () => {
    if (!user) return alert("Please login to send voice notes");
    if (!chatWsRef.current || chatWsRef.current.readyState !== WebSocket.OPEN) { alert("⚠️ Chat not connected."); connectChat(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordingStreamRef.current = stream; audioChunksRef.current = [];
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus") ? "audio/webm;codecs=opus" : MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : MediaRecorder.isTypeSupported("audio/ogg;codecs=opus") ? "audio/ogg;codecs=opus" : "";
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      recorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) audioChunksRef.current.push(e.data); };
      recorder.onstop = async () => {
        setVoiceNoteSending(true);
        try {
          const audioBlob = new Blob(audioChunksRef.current, { type: mimeType || "audio/webm" });
          if (audioBlob.size > 1.5 * 1024 * 1024) { alert("❌ Voice note too long (max ~1.5MB)."); setVoiceNoteSending(false); cleanupRecording(); return; }
          const reader = new FileReader();
          reader.onloadend = () => {
            if (chatWsRef.current && chatWsRef.current.readyState === WebSocket.OPEN)
              chatWsRef.current.send(JSON.stringify({ type: "voice", username: user.username, avatar: profilePic || "", audio: reader.result, duration: recordingTime, mimeType: mimeType || "audio/webm" }));
            else alert("⚠️ Chat disconnected while recording. Voice note not sent.");
            setVoiceNoteSending(false); cleanupRecording();
          };
          reader.onerror = () => { alert("❌ Failed to process voice note."); setVoiceNoteSending(false); cleanupRecording(); };
          reader.readAsDataURL(audioBlob);
        } catch (err) { console.error("Voice note error:", err); alert("❌ Failed to send voice note: " + err.message); setVoiceNoteSending(false); cleanupRecording(); }
      };
      recorder.start(); setIsRecording(true); setRecordingTime(0);
      recordingTimerRef.current = setInterval(() => {
        setRecordingTime((prev) => { const next = prev + 1; if (next >= 60 && mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") stopVoiceNote(); return next; });
      }, 1000);
    } catch (err) { console.error("Mic access error:", err); alert("❌ Microphone access denied: " + err.message); }
  };

  const stopVoiceNote = () => { if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") mediaRecorderRef.current.stop(); if (recordingTimerRef.current) { clearInterval(recordingTimerRef.current); recordingTimerRef.current = null; } setIsRecording(false); };
  const cancelVoiceNote = () => { cleanupRecording(); };
  const formatDuration = (seconds) => { const mins = Math.floor(seconds / 60); const secs = seconds % 60; return `${mins}:${secs.toString().padStart(2, "0")}`; };

  // SEND AUDIO FILE IN GLOBAL CHAT
  const sendChatAudioFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!user) return alert("Please login to send audio files");
    if (!chatWsRef.current || chatWsRef.current.readyState !== WebSocket.OPEN) { alert("⚠️ Chat not connected."); e.target.value = ""; return; }
    if (!file.type.startsWith("audio/")) { alert("❌ Please select an audio file (MP3, WAV, OGG, M4A, etc.)"); e.target.value = ""; return; }
    if (file.size > 5 * 1024 * 1024) { alert("❌ Audio file too large (max 5MB)."); e.target.value = ""; return; }
    const fileName = file.name.length > 30 ? file.name.substring(0, 27) + "..." : file.name;
    const reader = new FileReader();
    reader.onloadend = () => {
      if (chatWsRef.current && chatWsRef.current.readyState === WebSocket.OPEN) {
        chatWsRef.current.send(JSON.stringify({
          type: "voice",
          username: user.username,
          avatar: profilePic || "",
          audio: reader.result,
          duration: 0,
          mimeType: file.type || "audio/mpeg",
          fileName: fileName,
          isFile: true
        }));
      } else { alert("⚠️ Disconnected. Audio file not sent."); }
    };
    reader.onerror = () => { alert("❌ Failed to read audio file."); };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  // FORGOT PASSWORD
  const handleForgotPassword = async () => {
    if (!forgotEmail.trim()) { setForgotError("Please enter your email address"); setForgotMessage(""); return; }
    setForgotLoading(true); setForgotError(""); setForgotMessage("");
    try {
      const res = await fetch(`${FORGOT_PASSWORD_API}/request-reset`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: forgotEmail.trim() }) });
      const data = await res.json();
      if (res.ok && data.success) { setForgotMessage("✅ Password reset link sent! Check your email inbox."); setForgotEmail(""); }
      else setForgotError(data.error || data.message || "Failed to send reset link. Please try again.");
    } catch (err) { setForgotError("Failed to connect to the password reset service. Please try again."); }
    setForgotLoading(false);
  };

  const openForgotPassword = () => { setShowAuth(false); setShowForgotPassword(true); setForgotEmail(""); setForgotMessage(""); setForgotError(""); };

  const handleAuth = async () => {
    if (!authUsername.trim() || !authPassword.trim()) return alert("Please enter username and password");
    if (!authEmail.trim()) return alert("Please enter your email address");
    try {
      const payload = authMode === "login"
        ? { email: authEmail.trim(), username: authUsername, password: authPassword }
        : { username: authUsername, email: authEmail, password: authPassword };
      const res = await fetch(`${AUTH_API}/${authMode === "login" ? "login" : "signup"}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await res.json();
      if (data.error) return alert("❌ " + data.error);
      localStorage.setItem("naijaflix_token", data.token);
      setUser(data.user);
      if (data.user.profilePic) setProfilePic(data.user.profilePic);
      if (data.user.creatorId) setCreatorId(data.user.creatorId);
      setShowAuth(false); setAuthUsername(""); setAuthEmail(""); setAuthPassword("");
      if (authMode === "signup") alert("✅ Account created! Welcome to NaijaFlix");
    } catch (err) { alert("❌ Failed to connect to auth server"); }
  };

  const handleLogout = async () => {
    localStorage.removeItem("naijaflix_token"); setUser(null); setProfilePic(""); setCreatorId(""); setCreatorDashboard(null); setIsVerifiedCreator(false); setShowProfile(false);
    disconnectChat(); closePrivateChat(); setShowChat(false); alert("👋 Logged out. See you soon!");
  };

  const endLive = async () => {
    if (!confirm("End the live stream? This will disconnect the broadcaster.")) return;
    setEndingLive(true);
    try { await fetch(`${LIVE_API}/api/end-live`, { method: "POST" }); cleanupWebcam(); setIsLive(false); alert("✅ Stream ended."); } catch { alert("Failed to end stream"); }
    setEndingLive(false);
  };

  const uploadProfilePic = async (e) => {
    const file = e.target.files[0]; if (!file) return;
    try {
      const filename = encodeURIComponent(file.name); const contentType = encodeURIComponent(file.type || "image/jpeg"); const key = localStorage.getItem("adminKey") || "";
      const res = await fetch(`${API_URL}/api/upload/single?filename=${filename}&contentType=${contentType}`, { method: "POST", body: file, headers: { "x-admin-key": key } });
      const data = await res.json();
      if (data.success) { const token = getToken(); await fetch(`${AUTH_API}/update-profile`, { method: "POST", headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` }, body: JSON.stringify({ profilePic: data.publicUrl }) }); setProfilePic(data.publicUrl); alert("✅ Profile picture updated!"); }
      else alert("❌ " + (data.error || "Upload failed"));
    } catch (err) { alert("Failed to upload profile picture"); }
  };

  const saveAdminKey = () => { if (!adminKeyInput.trim()) return alert("Enter your admin key"); localStorage.setItem("adminKey", adminKeyInput); setAdminKey(adminKeyInput); setShowAdminSetup(false); setAdminKeyInput(""); alert("✅ Admin key saved!"); };
  const clearAdminKey = () => { localStorage.removeItem("adminKey"); setAdminKey(""); alert("Admin key removed."); };

  const fetchMovies = async () => {
    setLoading(true); setLoadError(false);
    try {
      const res = await axios.get(`${API_URL}/movies?t=${Date.now()}`); const moviesData = Array.isArray(res.data) ? res.data : (res.data.movies || []); setMovies(moviesData);
      try { const likeRes = await axios.get(`${API_URL}/movies/likes`); if (likeRes.data && Array.isArray(likeRes.data)) setLikeCounts(Object.fromEntries(likeRes.data.map(l => [l.id, l.likes]))); }
      catch { moviesData.forEach(async (m) => { try { const likeRes = await axios.get(`${API_URL}/movies/${m.id}/likes`); setLikeCounts(prev => ({ ...prev, [m.id]: likeRes.data.likes })); } catch {} }); }
    } catch (err) { console.error("Failed to load movies:", err); setLoadError(true); }
    setLoading(false);
  };

  const fetchRequests = async () => { try { const res = await axios.get(`${API_URL}/requests`); setRequests((Array.isArray(res.data) ? res.data : (res.data.requests || [])).filter(r => r.category !== "Report")); } catch (err) { console.error("Failed to load requests:", err); } };
  const fetchVerifiedCreators = async () => { try { const res = await fetch(`${TIPS_API}/creators/verified`); const data = await res.json(); if (data.verified) setVerifiedCreators(data.verified); } catch (err) { console.error("Failed to load verified creators:", err); } };

  useEffect(() => { fetchMovies(); fetchRequests(); fetchVerifiedCreators(); }, []);

  useEffect(() => {
    if (movies.length === 0) return;
    fetch(`${TIPS_API}/trending`).then(res => res.json()).then(data => {
      if (data.trending && Array.isArray(data.trending)) {
        const matched = movies.filter(m => m.approved === 1 && data.trending.some(t => String(t.movieId) === String(m.id)))
          .map(m => ({ ...m, recentViews: data.trending.find(t => String(t.movieId) === String(m.id))?.views || 0 })).sort((a, b) => (b.recentViews || 0) - (a.recentViews || 0));
        setTrendingMovies(matched);
      }
    }).catch(err => console.error("Failed to load trending:", err));
  }, [movies]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search); const movieId = params.get("movie");
    if (movieId && movies.length > 0) { const m = movies.find((x) => String(x.id) === String(movieId)); if (m) setSelectedMovie(m); }
  }, [movies]);

  const handleDelete = async (id) => { if (!adminKey) return alert("⚠️ Admin key required."); if (confirm('Delete this movie?')) { setDeleteLoading(true); try { await axios.delete(`${API_URL}/movies/${id}`, { headers: { "x-admin-key": adminKey } }); fetchMovies(); } catch (err) { alert("Failed to delete: " + (err.response?.data?.error || "Unknown error")); } setDeleteLoading(false); } };
  const approveMovie = async (id) => { if (!adminKey) return alert("⚠️ Admin key required."); setApproveLoading(true); try { await axios.post(`${API_URL}/movies/${id}/approve`, {}, { headers: { "x-admin-key": adminKey } }); alert("✅ Movie approved!"); fetchMovies(); } catch (err) { alert("Failed to approve: " + (err.response?.data?.error || "Unknown error")); } setApproveLoading(false); };

  const saveProgress = (movie, progress) => { if (!isFinite(progress) || progress <= 0) return; let saved = JSON.parse(localStorage.getItem("continueWatching") || "[]"); saved = saved.filter(m => m.id !== movie.id); if (progress > 0 && progress < 95) saved.unshift({ ...movie, progress, savedAt: Date.now() }); saved = saved.slice(0, 10); localStorage.setItem("continueWatching", JSON.stringify(saved)); setContinueWatching(saved); };
  const handleTimeUpdate = (e, movie) => { const now = Date.now(); if (now - lastSaveRef.current < 5000) return; if (!isFinite(e.target.duration) || e.target.duration === 0) return; lastSaveRef.current = now; const progress = (e.target.currentTime / e.target.duration) * 100; saveProgress(movie, progress); };
  const trackView = async (movieId) => { try { await fetch(`${TIPS_API}/track-view`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ movieId }) }); } catch (err) { console.error("View tracking error:", err); } };
  const tipCreator = async (creatorId, amountNaira, viewerEmail) => { if (!creatorId) return alert("This movie has no creator assigned yet."); if (tipLoading) return; const amountKobo = amountNaira * 100; setTipLoading(true); try { const res = await fetch(`${TIPS_API}/tips`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ creatorId, viewerEmail, amountKobo }) }); const data = await res.json(); if (data.success) window.location.href = data.authorizationUrl; else alert("❌ " + (data.error || "Failed to start payment")); } catch (err) { alert("Failed to send tip"); } setTipLoading(false); };

  const fetchDashboard = async (id) => { try { const res = await fetch(`${TIPS_API}/creators/${id}`); const data = await res.json(); if (data.error) { alert("❌ " + data.error); return; } setCreatorDashboard(data); const verified = !!(data.is_verified || (data.creator && data.creator.is_verified)); setIsVerifiedCreator(verified); } catch (err) { alert("Failed to load dashboard"); } };
  const checkVerification = async () => { if (!creatorId) return; try { const res = await fetch(`${TIPS_API}/creators/check-verification`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ creatorId }) }); const data = await res.json(); if (data.verified) { alert("🎉 " + (data.message || "You are now verified!")); setIsVerifiedCreator(true); fetchDashboard(creatorId); fetchVerifiedCreators(); } else if (data.alreadyVerified) { setIsVerifiedCreator(true); alert("✅ You're already verified!"); } else alert("Not eligible yet. " + data.reason); } catch (err) { alert("Failed to check verification"); } };
  const fetchBanks = async () => { try { const res = await fetch(`${TIPS_API}/banks`); const data = await res.json(); if (data.status && data.data) setBanks(data.data); } catch (err) { console.error("Failed to load banks:", err); } };

  const registerCreator = async () => {
    if (!creatorName.trim() || !creatorEmail.trim() || !creatorAccountNumber.trim() || !creatorBankCode.trim()) return alert("Please fill in all fields");
    if (registerLoading) return; setRegisterLoading(true);
    try { const res = await fetch(`${TIPS_API}/creators`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: creatorName, email: creatorEmail, accountNumber: creatorAccountNumber, bankCode: creatorBankCode }) }); const data = await res.json();
      if (data.success) { setCreatorId(data.creatorId); setIsVerifiedCreator(false); setShowCreatorSignup(false); const token = getToken(); await fetch(`${AUTH_API}/update-profile`, { method: "POST", headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` }, body: JSON.stringify({ creatorId: data.creatorId }) }); alert("✅ Creator account created!"); fetchDashboard(data.creatorId); }
      else alert("❌ " + (data.error || "Failed to register"));
    } catch (err) { alert("Failed to register as creator"); }
    setRegisterLoading(false);
  };

  const requestPayout = async () => { if (!creatorId) return; if (payoutLoading) return; if (!confirm("Request payout for your available balance?")) return; setPayoutLoading(true); try { const res = await fetch(`${TIPS_API}/payouts/request`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ creatorId }) }); const data = await res.json(); if (data.success) { alert("✅ Payout initiated!"); fetchDashboard(creatorId); } else alert("❌ " + (data.error || "Payout failed")); } catch (err) { alert("Failed to request payout"); } setPayoutLoading(false); };
  const assignMovieToCreator = async (movieId, cId) => { try { const res = await fetch(`${TIPS_API}/assign-movie`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ movieId, creatorId: cId }) }); const data = await res.json(); if (data.success) alert("✅ Movie assigned to creator!"); else alert("❌ " + (data.error || "Failed to assign")); } catch (err) { alert("Failed to assign movie"); } };

  const handleUploadComplete = async (uploadedMovie) => {
    await fetchMovies();
    try {
      const movieToModerate = uploadedMovie || null;
      if (!movieToModerate) {
        const res = await axios.get(`${API_URL}/movies?t=${Date.now()}`); const allMovies = res.data; const latest = allMovies[0];
        if (latest && latest.posterUrl) { await fetch("https://moviebox-moderator.umoruanthony345.workers.dev/moderate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ movieId: latest.id, posterUrl: latest.posterUrl }) }); await fetchMovies(); }
        if (creatorId) { const unassigned = allMovies.filter(m => !m.creator_id).sort((a, b) => b.id - a.id); if (unassigned.length > 0) { await assignMovieToCreator(unassigned[0].id, creatorId); alert("✅ Video uploaded and auto-assigned to your creator account!"); } }
        return;
      }
      if (movieToModerate.posterUrl) { await fetch("https://moviebox-moderator.umoruanthony345.workers.dev/moderate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ movieId: movieToModerate.id, posterUrl: movieToModerate.posterUrl }) }); await fetchMovies(); }
      if (creatorId && movieToModerate.id) { await assignMovieToCreator(movieToModerate.id, creatorId); alert("✅ Video uploaded and auto-assigned to your creator account!"); }
    } catch (err) { console.error("Upload complete error:", err); }
  };

  const handleDownload = async (movie) => { try { alert("📥 Downloading for offline..."); await downloadVideo(movie.videoUrl, movie.title, { onProgress: (p) => console.log(`Download: ${Math.round(p * 100)}%`) }); alert("✅ Downloaded! You can now watch this movie offline."); } catch (err) { alert("❌ Download failed: " + err.message); } };
  const toggleLike = async (movieId) => { if (!user) return alert("Please login to like"); try { const res = await axios.post(`${API_URL}/movies/${movieId}/likes`, { username: user.username }); if (res.data.success) { let liked = [...likedMovies]; if (res.data.action === "liked") liked.push(movieId); else liked = liked.filter(id => id !== movieId); setLikedMovies(liked); localStorage.setItem("likedMovies", JSON.stringify(liked)); setLikeCounts(prev => ({ ...prev, [movieId]: res.data.likes })); } } catch (err) { alert("Failed to like"); } };
  const handleShare = async (movie) => { const shareUrl = `https://og.naijaflix.site/movie/${movie.id}`; const shareText = `🎬 Check out "${movie.title}" on NaijaFlix!`; if (navigator.share) { try { await navigator.share({ title: movie.title, text: shareText, url: shareUrl }); } catch (err) {} } else { try { await navigator.clipboard.writeText(`${shareText} ${shareUrl}`); alert("🔗 Link copied!"); } catch (err) { prompt("Copy this link:", `${shareText} ${shareUrl}`); } } };
  const fetchComments = async (movieId) => { try { const res = await axios.get(`${API_URL}/movies/${movieId}/comments`); setAllComments(prev => ({ ...prev, [movieId]: res.data })); } catch (err) { console.error("Failed to load comments:", err); } };
  const submitComment = async (movieId) => { if (!user) return alert("Please login to comment"); if (!commentText.trim()) return; try { const res = await axios.post(`${API_URL}/movies/${movieId}/comments`, { username: user.username, text: commentText }); if (res.data.success) { setCommentText(""); fetchComments(movieId); } } catch (err) { alert("Failed to comment"); } };
  const deleteComment = async (commentId, movieId) => { if (!adminKey) return alert("⚠️ Admin key required."); try { await axios.delete(`${API_URL}/comments/${commentId}`, { headers: { "x-admin-key": adminKey } }); fetchComments(movieId); } catch (err) { alert("Failed to delete comment"); } };
  const voteRequest = async (id) => { const voterId = localStorage.getItem("voterId") || `user_${Date.now()}`; localStorage.setItem("voterId", voterId); try { await axios.post(`${API_URL}/requests/${id}/vote`, { voter: voterId }); fetchRequests(); } catch (err) { alert(err.response?.data?.error || "Failed to vote"); } };
  const submitRequest = async () => { if (!reqTitle.trim()) return alert("Please enter a movie title"); try { await axios.post(`${API_URL}/requests`, { title: reqTitle, category: reqCategory, description: reqDesc }); setReqTitle(""); setReqDesc(""); fetchRequests(); alert("✅ Request submitted!"); } catch (err) { alert("Failed to submit request"); } };
  const deleteRequest = async (id) => { if (!adminKey) return alert("⚠️ Admin key required."); try { await axios.delete(`${API_URL}/requests/${id}`, { headers: { "x-admin-key": adminKey } }); fetchRequests(); } catch (err) { alert("Failed to delete request"); } };
  const reportMovie = async (movie) => { const reason = prompt("Why are you reporting this video?"); if (!reason || !reason.trim()) return; const sanitizedReason = reason.trim().replace(/[<>]/g, ''); try { try { await axios.post(`${API_URL}/reports`, { movieId: movie.id, title: movie.title, reason: sanitizedReason, reporter: user?.username || "anonymous" }); alert("✅ Reported!"); } catch { await axios.post(`${API_URL}/requests`, { title: `🚨 REPORT: ${movie.title}`, category: "Report", description: `Movie ID: ${movie.id} - ${sanitizedReason}` }); alert("✅ Reported!"); } } catch (err) { alert("Failed to report"); } };

  const filtered = useMemo(() => movies.filter(m => {
    if (appSettings.familyMode && (m.category === 'Shorts' || m.category === 'Drama')) return false;
    const matchSearch = (m.title && m.title.toLowerCase().includes(search.toLowerCase())) || (m.description && m.description.toLowerCase().includes(search.toLowerCase()));
    const matchCat = category === "All" || m.category === category;
    const moodCats = mood ? moods.find(mo => mo.label === mood)?.cats : null;
    const matchMood = !mood || (moodCats && moodCats.includes(m.category));
    return m.approved === 1 && matchSearch && matchCat && matchMood;
  }), [movies, search, category, mood, appSettings.familyMode]);

  const moviesByCategory = useMemo(() => {
    const result = {};
    if (category === "All" && !search && !mood) { categories.slice(1).forEach(cat => { if (appSettings.familyMode && (cat === 'Shorts' || cat === 'Drama')) return; const catMovies = movies.filter(m => m.category === cat && m.approved === 1); if (catMovies.length > 0) result[cat] = catMovies; }); }
    else { if (filtered.length > 0) result["Results"] = filtered; }
    return result;
  }, [filtered, category, search, mood, movies, appSettings.familyMode]);

  const isVerified = isVerifiedCreator || (creatorDashboard && (creatorDashboard.is_verified || (creatorDashboard.creator && creatorDashboard.creator.is_verified)));
  const openProfile = () => { setShowProfile(true); if (creatorId) fetchDashboard(creatorId); };
  return (
    <ErrorBoundary>
    <div className="home">
      <div className="nav">
        <div className="nav-left"><span className="nav-logo">🎬NaijaFlix</span></div>
        <div className="nav-right" style={{ display: "flex", gap: "8px", alignItems: "center" }}>
          {user ? (
            <>
              <div style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: "6px" }} onClick={openProfile}>
                {profilePic ? <img src={profilePic} alt="profile" style={{ width: "28px", height: "28px", borderRadius: "50%", objectFit: "cover" }} /> : <span style={{ fontSize: "20px" }}>👤</span>}
                <span style={{ fontSize: "14px", color: "#888", display: "inline-flex", alignItems: "center", gap: "2px" }}>@{user.username}{isVerified && <VerifiedBadge size={14} />}</span>
              </div>
              <button className="theme-toggle" onClick={handleLogout} style={{ fontSize: "14px" }}>🚪 Logout</button>
            </>
          ) : <button className="theme-toggle" onClick={() => { setAuthMode("login"); setShowAuth(true); }} style={{ fontSize: "14px" }}>🔑 Login</button>}
          <button className="theme-toggle" onClick={() => { setShowCreatorDashboard(!showCreatorDashboard); if (creatorId) fetchDashboard(creatorId); }} style={{ fontSize: "16px" }}>💰 Creator</button>
          <button className="theme-toggle" onClick={() => setShowAdminSetup(true)} style={{ fontSize: "16px" }}>⚙️</button>
          <button className="theme-toggle" onClick={() => setShowLive(true)} style={{ fontSize: "16px", color: isLive ? "#e50914" : undefined }}>🔴 Live</button>
          <button className="theme-toggle" onClick={() => { if (!showChat) { setShowChat(true); connectChat(); } else { setShowChat(false); disconnectChat(); } }} style={{ fontSize: "16px" }}>💬 Chat</button>
          <button className="theme-toggle" onClick={() => setShowRequests(!showRequests)} style={{ fontSize: "16px" }}>🎯 Requests</button>
          <Help />
          <button className="theme-toggle" onClick={() => setShowSettings(true)} style={{ fontSize: "16px" }}>☰</button>
          <button className="theme-toggle" onClick={() => setDark(!dark)}>{dark ? "☀️" : "🌙"}</button>
        </div>
      </div>

      {showAuth && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }}>
          <div style={{ background: "var(--card)", borderRadius: "12px", padding: "24px", maxWidth: "350px", width: "90%", border: "1px solid var(--border)" }}>
            <h2 style={{ marginBottom: "16px", textAlign: "center" }}>{authMode === "login" ? "🔑 Login" : "📝 Sign Up"}</h2>
            <input type="email" placeholder="Email address" value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} style={{ width: "100%", padding: "12px", marginBottom: "12px", borderRadius: "6px", border: "1px solid var(--border)", background: "var(--bg)", color: "var(--text)", boxSizing: "border-box" }} />
            <input type="text" placeholder="Username" value={authUsername} onChange={(e) => setAuthUsername(e.target.value)} style={{ width: "100%", padding: "12px", marginBottom: "12px", borderRadius: "6px", border: "1px solid var(--border)", background: "var(--bg)", color: "var(--text)", boxSizing: "border-box" }} />
            <input type="password" placeholder="Password" value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} style={{ width: "100%", padding: "12px", marginBottom: "16px", borderRadius: "6px", border: "1px solid var(--border)", background: "var(--bg)", color: "var(--text)", boxSizing: "border-box" }} />
            <button onClick={handleAuth} style={{ width: "100%", padding: "12px", background: "var(--red)", color: "white", border: "none", borderRadius: "6px", cursor: "pointer", fontWeight: "600", marginBottom: "12px" }}>{authMode === "login" ? "Login" : "Create Account"}</button>
            <p style={{ textAlign: "center", fontSize: "14px", color: "#888" }}>{authMode === "login" ? <>Don't have an account? <span style={{ color: "var(--red)", cursor: "pointer" }} onClick={() => setAuthMode("signup")}>Sign Up</span></> : <>Already have an account? <span style={{ color: "var(--red)", cursor: "pointer" }} onClick={() => setAuthMode("login")}>Login</span></>}</p>
            {authMode === "login" && <p style={{ textAlign: "center", fontSize: "14px", marginTop: "8px" }}><span style={{ color: "#1DA1F2", cursor: "pointer", textDecoration: "underline" }} onClick={openForgotPassword}>🔑 Forgot Password?</span></p>}
            <button onClick={() => setShowAuth(false)} style={{ width: "100%", padding: "10px", background: "transparent", color: "#888", border: "none", cursor: "pointer", marginTop: "8px" }}>Cancel</button>
          </div>
        </div>
      )}

      {showForgotPassword && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }}>
          <div style={{ background: "var(--card)", borderRadius: "12px", padding: "24px", maxWidth: "380px", width: "90%", border: "1px solid var(--border)" }}>
            <h2 style={{ marginBottom: "16px", textAlign: "center" }}>🔑 Forgot Password</h2>
            <p style={{ fontSize: "13px", color: "#888", marginBottom: "16px", textAlign: "center" }}>Enter your email address and we'll send you a link to reset your password.</p>
            <input type="email" placeholder="Enter your email address" value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") handleForgotPassword(); }} style={{ width: "100%", padding: "12px", marginBottom: "12px", borderRadius: "6px", border: "1px solid var(--border)", background: "var(--bg)", color: "var(--text)", boxSizing: "border-box" }} />
            {forgotError && <p style={{ fontSize: "13px", color: "#f44336", marginBottom: "12px", textAlign: "center" }}>{forgotError}</p>}
            {forgotMessage && <p style={{ fontSize: "13px", color: "#4CAF50", marginBottom: "12px", textAlign: "center" }}>{forgotMessage}</p>}
            <button onClick={handleForgotPassword} disabled={forgotLoading} style={{ width: "100%", padding: "12px", background: "var(--red)", color: "white", border: "none", borderRadius: "6px", cursor: "pointer", fontWeight: "600", marginBottom: "12px", opacity: forgotLoading ? 0.6 : 1 }}>{forgotLoading ? "Sending..." : "Send Reset Link"}</button>
            <button onClick={() => { setShowForgotPassword(false); setForgotEmail(""); setForgotMessage(""); setForgotError(""); }} style={{ width: "100%", padding: "10px", background: "transparent", color: "#888", border: "none", cursor: "pointer" }}>← Back to Login</button>
          </div>
        </div>
      )}

      {showAdminSetup && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }}>
          <div style={{ background: "var(--card)", borderRadius: "12px", padding: "24px", maxWidth: "350px", width: "90%", border: "1px solid var(--border)" }}>
            <h2 style={{ marginBottom: "16px", textAlign: "center" }}>⚙️ Admin Setup</h2>
            <p style={{ fontSize: "13px", color: "#888", marginBottom: "12px", textAlign: "center" }}>Enter the admin key to upload and manage videos.</p>
            <input type="password" placeholder="Admin key" value={adminKeyInput} onChange={(e) => setAdminKeyInput(e.target.value)} style={{ width: "100%", padding: "12px", marginBottom: "12px", borderRadius: "6px", border: "1px solid var(--border)", background: "var(--bg)", color: "var(--text)", boxSizing: "border-box" }} />
            <button onClick={saveAdminKey} style={{ width: "100%", padding: "12px", background: "var(--red)", color: "white", border: "none", borderRadius: "6px", cursor: "pointer", fontWeight: "600", marginBottom: "8px" }}>Save Admin Key</button>
            {adminKey && <button onClick={clearAdminKey} style={{ width: "100%", padding: "10px", background: "transparent", color: "var(--text)", border: "1px solid var(--border)", borderRadius: "6px", cursor: "pointer" }}>Remove Admin Key</button>}
            <button onClick={() => setShowAdminSetup(false)} style={{ width: "100%", padding: "10px", background: "transparent", color: "#888", border: "none", cursor: "pointer", marginTop: "8px" }}>Cancel</button>
          </div>
        </div>
      )}

      {showProfile && user && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }} onClick={() => setShowProfile(false)}>
          <div style={{ background: "var(--card)", borderRadius: "12px", padding: "24px", maxWidth: "350px", width: "90%", border: "1px solid var(--border)", textAlign: "center" }} onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setShowProfile(false)} style={{ float: "right", background: "var(--red)", color: "white", border: "none", borderRadius: "50%", width: "32px", height: "32px", cursor: "pointer", fontSize: "16px" }}>✕</button>
            <div style={{ position: "relative", width: "80px", height: "80px", margin: "0 auto 12px" }}>
              {profilePic ? <img src={profilePic} alt="profile" style={{ width: "80px", height: "80px", borderRadius: "50%", objectFit: "cover", border: "2px solid var(--border)" }} /> : <div style={{ width: "80px", height: "80px", borderRadius: "50%", background: "var(--bg)", display: "flex", alignItems: "center", justifyContent: "center", border: "2px solid var(--border)" }}><span style={{ fontSize: "36px" }}>👤</span></div>}
              {isVerified && <div style={{ position: "absolute", bottom: "-2px", right: "-2px", background: "var(--card)", borderRadius: "50%", width: "26px", height: "26px", display: "flex", alignItems: "center", justifyContent: "center" }}><VerifiedBadge size={22} /></div>}
            </div>
            <h2 style={{ fontSize: "18px", marginBottom: "4px", display: "flex", alignItems: "center", justifyContent: "center", gap: "4px" }}>@{user.username}{isVerified && <VerifiedBadge size={16} />}</h2>
            {isVerified ? <div style={{ display: "inline-flex", alignItems: "center", gap: "4px", padding: "6px 14px", background: "rgba(29,161,242,0.1)", borderRadius: "20px", marginBottom: "16px", border: "1px solid rgba(29,161,242,0.3)" }}><VerifiedBadge size={14} /><span style={{ fontSize: "13px", fontWeight: "600", color: "#1DA1F2" }}>Verified Creator</span></div>
            : creatorId ? <div style={{ display: "inline-flex", alignItems: "center", gap: "4px", padding: "6px 14px", background: "rgba(255,193,7,0.1)", borderRadius: "20px", marginBottom: "16px", border: "1px solid rgba(255,193,7,0.3)" }}><span style={{ fontSize: "13px", fontWeight: "600", color: "#FFC107" }}>🎬 Creator (Pending Verification)</span></div>
            : <p style={{ fontSize: "13px", color: "#888", marginBottom: "16px" }}>Regular User</p>}
            <label style={{ display: "block", padding: "12px", background: "var(--red)", color: "white", borderRadius: "8px", cursor: "pointer", fontWeight: "600", fontSize: "14px", marginBottom: "8px" }}>📷 Change Profile Picture<input type="file" accept="image/*" onChange={uploadProfilePic} style={{ display: "none" }} /></label>
            {creatorId && <button onClick={() => { setShowProfile(false); setShowCreatorDashboard(true); fetchDashboard(creatorId); }} style={{ width: "100%", padding: "12px", background: "transparent", color: "var(--text)", border: "1px solid var(--border)", borderRadius: "8px", cursor: "pointer", fontWeight: "600", fontSize: "14px", marginBottom: "8px" }}>💰 Open Creator Dashboard</button>}
            {!creatorId && <button onClick={() => { setShowProfile(false); setShowCreatorSignup(true); fetchBanks(); }} style={{ width: "100%", padding: "12px", background: "transparent", color: "var(--text)", border: "1px solid var(--border)", borderRadius: "8px", cursor: "pointer", fontWeight: "600", fontSize: "14px", marginBottom: "8px" }}>🎬 Become a Creator</button>}
            {user && <button onClick={() => { setShowProfile(false); setShowResetPassword(true); }} style={{ width: "100%", padding: "12px", background: "transparent", color: "var(--text)", border: "1px solid var(--border)", borderRadius: "8px", cursor: "pointer", fontWeight: "600", fontSize: "14px", marginBottom: "8px" }}>🔑 Reset Password</button>}
            <button onClick={() => { setShowProfile(false); handleLogout(); }} style={{ width: "100%", padding: "12px", background: "transparent", color: "#f44336", border: "1px solid #f44336", borderRadius: "8px", cursor: "pointer", fontWeight: "600", fontSize: "14px" }}>🚪 Logout</button>
          </div>
        </div>
      )}

      {viewedUser && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }} onClick={() => setViewedUser(null)}>
          <div style={{ background: "var(--card)", borderRadius: "12px", padding: "24px", maxWidth: "350px", width: "90%", border: "1px solid var(--border)", textAlign: "center" }} onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setViewedUser(null)} style={{ float: "right", background: "var(--red)", color: "white", border: "none", borderRadius: "50%", width: "32px", height: "32px", cursor: "pointer", fontSize: "16px" }}>✕</button>
            <div style={{ width: "80px", height: "80px", margin: "0 auto 12px" }}>
              {viewedUser.avatar ? <img src={viewedUser.avatar} alt="profile" style={{ width: "80px", height: "80px", borderRadius: "50%", objectFit: "cover", border: "2px solid var(--border)" }} /> : <div style={{ width: "80px", height: "80px", borderRadius: "50%", background: "var(--bg)", display: "flex", alignItems: "center", justifyContent: "center", border: "2px solid var(--border)" }}><span style={{ fontSize: "36px" }}>👤</span></div>}
            </div>
            <h2 style={{ fontSize: "18px", marginBottom: "16px" }}>@{viewedUser.username}</h2>
            <button onClick={() => { const u = viewedUser; setViewedUser(null); openPrivateChat({ username: u.username, avatar: u.avatar }); }} style={{ width: "100%", padding: "12px", background: "var(--red)", color: "white", border: "none", borderRadius: "8px", cursor: "pointer", fontWeight: "600", fontSize: "14px" }}>💬 Send Message</button>
          </div>
        </div>
      )}

      {showResetPassword && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }}>
          <div style={{ background: "var(--card)", borderRadius: "12px", padding: "16px", maxWidth: "420px", width: "90%", border: "1px solid var(--border)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
              <h2 style={{ fontSize: "18px" }}>🔑 Reset Password</h2>
              <button onClick={() => setShowResetPassword(false)} style={{ background: "var(--red)", color: "white", border: "none", borderRadius: "50%", width: "32px", height: "32px", cursor: "pointer", fontSize: "16px" }}>✕</button>
            </div>
            <iframe src={RESET_PASSWORD_API} style={{ width: "100%", height: "400px", border: "1px solid var(--border)", borderRadius: "8px", background: "var(--bg)" }} title="Reset Password" />
          </div>
        </div>
      )}

      {showCreatorSignup && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }}>
          <div style={{ background: "var(--card)", borderRadius: "12px", padding: "24px", maxWidth: "400px", width: "90%", border: "1px solid var(--border)" }}>
            <h2 style={{ marginBottom: "16px", textAlign: "center" }}>💰 Become a Creator</h2>
            <p style={{ fontSize: "13px", color: "#888", marginBottom: "16px", textAlign: "center" }}>Sign up to receive tips and earn ad revenue from your videos.</p>
            <input type="text" placeholder="Your name" value={creatorName} onChange={(e) => setCreatorName(e.target.value)} style={{ width: "100%", padding: "12px", marginBottom: "12px", borderRadius: "6px", border: "1px solid var(--border)", background: "var(--bg)", color: "var(--text)", boxSizing: "border-box" }} />
            <input type="email" placeholder="Email address" value={creatorEmail} onChange={(e) => setCreatorEmail(e.target.value)} style={{ width: "100%", padding: "12px", marginBottom: "12px", borderRadius: "6px", border: "1px solid var(--border)", background: "var(--bg)", color: "var(--text)", boxSizing: "border-box" }} />
            <input type="text" placeholder="Bank account number" value={creatorAccountNumber} onChange={(e) => setCreatorAccountNumber(e.target.value)} style={{ width: "100%", padding: "12px", marginBottom: "12px", borderRadius: "6px", border: "1px solid var(--border)", background: "var(--bg)", color: "var(--text)", boxSizing: "border-box" }} />
            <select value={creatorBankCode} onChange={(e) => setCreatorBankCode(e.target.value)} onClick={fetchBanks} style={{ width: "100%", padding: "12px", marginBottom: "16px", borderRadius: "6px", border: "1px solid var(--border)", background: "var(--bg)", color: "var(--text)", boxSizing: "border-box" }}>
              <option value="">Select your bank</option>
              {banks.map(b => <option key={b.code} value={b.code}>{b.name}</option>)}
            </select>
            <button onClick={registerCreator} disabled={registerLoading} style={{ width: "100%", padding: "12px", background: "var(--red)", color: "white", border: "none", borderRadius: "6px", cursor: "pointer", fontWeight: "600", marginBottom: "8px", opacity: registerLoading ? 0.6 : 1 }}>{registerLoading ? "Registering..." : "Register as Creator"}</button>
            <button onClick={() => setShowCreatorSignup(false)} style={{ width: "100%", padding: "10px", background: "transparent", color: "#888", border: "none", cursor: "pointer" }}>Cancel</button>
          </div>
        </div>
      )}

      {showCreatorDashboard && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999, overflow: "auto" }}>
          <div style={{ background: "var(--card)", borderRadius: "12px", padding: "24px", maxWidth: "500px", width: "90%", border: "1px solid var(--border)", marginTop: "20px", marginBottom: "20px" }}>
            <button onClick={() => setShowCreatorDashboard(false)} style={{ float: "right", background: "var(--red)", color: "white", border: "none", borderRadius: "50%", width: "32px", height: "32px", cursor: "pointer", fontSize: "16px" }}>✕</button>
            <h2 style={{ marginBottom: "16px" }}>💰 Creator Dashboard</h2>
            {isVerified && <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "16px", padding: "10px 14px", background: "var(--bg)", borderRadius: "8px", border: "1px solid var(--border)" }}><VerifiedBadge size={18} /><span style={{ fontSize: "14px", fontWeight: "600", color: "#1DA1F2" }}>Verified Creator</span></div>}
            {!creatorId ? <div style={{ textAlign: "center", padding: "20px" }}><p style={{ color: "#888", marginBottom: "16px" }}>You're not registered as a creator yet.</p><button onClick={() => { setShowCreatorSignup(true); fetchBanks(); }} style={{ padding: "12px 24px", background: "var(--red)", color: "white", border: "none", borderRadius: "6px", cursor: "pointer", fontWeight: "600" }}>Become a Creator</button></div>
            : !creatorDashboard ? <div style={{ textAlign: "center", padding: "20px" }}><button onClick={() => fetchDashboard(creatorId)} style={{ padding: "12px 24px", background: "var(--red)", color: "white", border: "none", borderRadius: "6px", cursor: "pointer", fontWeight: "600" }}>Load My Dashboard</button></div>
            : (
              <>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "16px" }}>
                  <div style={{ background: "var(--bg)", padding: "16px", borderRadius: "8px", border: "1px solid var(--border)" }}><p style={{ color: "#888", fontSize: "13px" }}>Total Views</p><p style={{ color: "var(--text)", fontSize: "22px", fontWeight: "bold" }}>{(creatorDashboard.stats.totalViews || 0).toLocaleString()}</p></div>
                  <div style={{ background: "var(--bg)", padding: "16px", borderRadius: "8px", border: "1px solid var(--border)" }}><p style={{ color: "#888", fontSize: "13px" }}>Ad Revenue (55%)</p><p style={{ color: "var(--text)", fontSize: "22px", fontWeight: "bold" }}>₦{creatorDashboard.stats.creatorAdShareNaira}</p></div>
                  <div style={{ background: "var(--bg)", padding: "16px", borderRadius: "8px", border: "1px solid var(--border)" }}><p style={{ color: "#888", fontSize: "13px" }}>Tips Received</p><p style={{ color: "var(--text)", fontSize: "22px", fontWeight: "bold" }}>₦{creatorDashboard.stats.totalTipsNaira}</p></div>
                  <div style={{ background: "var(--bg)", padding: "16px", borderRadius: "8px", border: "1px solid var(--border)" }}><p style={{ color: "#888", fontSize: "13px" }}>Total Earnings</p><p style={{ color: "var(--text)", fontSize: "22px", fontWeight: "bold" }}>₦{creatorDashboard.stats.totalEarningsNaira}</p></div>
                  <div style={{ background: "var(--bg)", padding: "16px", borderRadius: "8px", border: "1px solid var(--border)" }}><p style={{ color: "#888", fontSize: "13px" }}>Paid Out</p><p style={{ color: "var(--text)", fontSize: "22px", fontWeight: "bold" }}>₦{creatorDashboard.stats.totalPaidOutNaira}</p></div>
                  <div style={{ background: "var(--bg)", padding: "16px", borderRadius: "8px", border: "1px solid var(--border)" }}><p style={{ color: "#888", fontSize: "13px" }}>Available Balance</p><p style={{ color: creatorDashboard.stats.eligibleForPayout ? "#4CAF50" : "var(--text)", fontSize: "22px", fontWeight: "bold" }}>₦{creatorDashboard.stats.balanceNaira}</p>{creatorDashboard.stats.eligibleForPayout && <p style={{ color: "#4CAF50", fontSize: "11px" }}>✓ Eligible for payout</p>}</div>
                </div>
                <h3 style={{ fontSize: "15px", marginBottom: "8px" }}>Your Movies</h3>
                <div style={{ maxHeight: "200px", overflowY: "auto", marginBottom: "16px" }}>
                  {(creatorDashboard.movies || []).length === 0 ? <p style={{ color: "#888", fontSize: "13px" }}>No movies assigned yet.</p>
                  : (creatorDashboard.movies || []).map(m => <div key={m.id} style={{ display: "flex", justifyContent: "space-between", padding: "10px", background: "var(--bg)", borderRadius: "6px", marginBottom: "6px", border: "1px solid var(--border)" }}><span style={{ fontSize: "13px" }}>{m.title}</span><span style={{ fontSize: "13px", color: "#888" }}>{(m.views || 0).toLocaleString()} views</span></div>)}
                </div>
                {creatorDashboard.stats.eligibleForPayout && <button onClick={requestPayout} disabled={payoutLoading} style={{ width: "100%", padding: "14px", background: "#4CAF50", color: "white", border: "none", borderRadius: "8px", cursor: "pointer", fontWeight: "bold", fontSize: "16px", opacity: payoutLoading ? 0.6 : 1 }}>{payoutLoading ? "Processing..." : `Request Payout (₦${creatorDashboard.stats.balanceNaira})`}</button>}
                {!creatorDashboard.stats.eligibleForPayout && <p style={{ textAlign: "center", fontSize: "12px", color: "#888" }}>Minimum payout: ₦10,000</p>}
                {!isVerified && <button onClick={checkVerification} style={{ width: "100%", padding: "12px", background: "#1DA1F2", color: "white", border: "none", borderRadius: "8px", cursor: "pointer", fontWeight: "600", fontSize: "14px", marginTop: "12px" }}>✅ Check Verification Eligibility</button>}
              </>
            )}
          </div>
        </div>
      )}

      {showSettings && <Settings user={user} onLogout={() => { handleLogout(); setShowSettings(false); }} settings={appSettings} setSettings={setAppSettings} />}

      <div style={{ padding: "16px", maxWidth: "1200px", margin: "0 auto" }}>
        <div className="search-bar"><input type="text" placeholder="🔍 Search movies..." value={search} onChange={(e) => setSearch(e.target.value)} className="search-input" /></div>
        <div style={{ marginBottom: "16px" }}>
          <p style={{ fontSize: "14px", color: "#888", marginBottom: "8px" }}>What's your mood?</p>
          <div className="category-pills">
            <button className={`pill ${mood === "" ? "pill-active" : ""}`} onClick={() => setMood("")}>📺 All</button>
            {moods.map(mo => <button key={mo.label} className={`pill ${mood === mo.label ? "pill-active" : ""}`} onClick={() => setMood(mo.label)}>{mo.emoji} {mo.label}</button>)}
          </div>
        </div>
        <div className="category-pills">{categories.map(cat => <button key={cat} className={`pill ${category === cat ? "pill-active" : ""}`} onClick={() => setCategory(cat)}>{cat}</button>)}</div>
        {adminKey && <R2Uploader onUpload={handleUploadComplete} />}
        {showRequests && (
          <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: "12px", padding: "20px", marginBottom: "20px" }}>
            <h2 style={{ marginBottom: "16px" }}>🎯 Request a Movie</h2>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "20px" }}>
              <input type="text" placeholder="Movie title you want..." value={reqTitle} onChange={(e) => setReqTitle(e.target.value)} style={{ flex: 1, minWidth: "200px", padding: "10px", borderRadius: "6px", border: "1px solid var(--border)", background: "var(--bg)", color: "var(--text)" }} />
              <select value={reqCategory} onChange={(e) => setReqCategory(e.target.value)} style={{ padding: "10px", borderRadius: "6px", border: "1px solid var(--border)", background: "var(--bg)", color: "var(--text)" }}>{categories.slice(1).map(c => <option key={c}>{c}</option>)}</select>
              <input type="text" placeholder="Description (optional)" value={reqDesc} onChange={(e) => setReqDesc(e.target.value)} style={{ flex: 1, minWidth: "200px", padding: "10px", borderRadius: "6px", border: "1px solid var(--border)", background: "var(--bg)", color: "var(--text)" }} />
              <button onClick={submitRequest} style={{ padding: "10px 20px", background: "var(--red)", color: "white", border: "none", borderRadius: "6px", cursor: "pointer", fontWeight: "600" }}>Submit</button>
            </div>
            {requests.length === 0 ? <p style={{ color: "#888", textAlign: "center" }}>No requests yet.</p>
            : <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>{requests.map(req => <div key={req.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px", border: "1px solid var(--border)", borderRadius: "8px", background: "var(--bg)" }}><div style={{ flex: 1 }}><h3 style={{ fontSize: "16px", marginBottom: "4px" }}>{req.title}</h3><div style={{ display: "flex", gap: "8px", alignItems: "center" }}><span style={{ fontSize: "12px", background: "var(--red)", color: "white", padding: "2px 8px", borderRadius: "10px" }}>{req.category}</span>{req.description && <span style={{ fontSize: "12px", color: "#888" }}>{req.description}</span>}</div></div><div style={{ display: "flex", alignItems: "center", gap: "8px" }}><button onClick={() => voteRequest(req.id)} style={{ padding: "6px 12px", background: "var(--red)", color: "white", border: "none", borderRadius: "6px", cursor: "pointer", fontSize: "14px" }}>👍 {req.votes || 0}</button>{adminKey && <button onClick={() => deleteRequest(req.id)} style={{ padding: "6px 10px", background: "transparent", color: "#f44336", border: "1px solid #f44336", borderRadius: "6px", cursor: "pointer", fontSize: "14px" }}>🗑️</button>}</div></div>)}</div>}
          </div>
        )}
        {loading ? <p style={{ textAlign: "center", padding: "40px", color: "#888" }}>Loading movies...</p>
        : loadError ? <div style={{ textAlign: "center", padding: "40px" }}><p style={{ color: "#f44336", marginBottom: "16px" }}>⚠️ Failed to load movies.</p><button onClick={fetchMovies} style={{ padding: "12px 24px", background: "var(--red)", color: "white", border: "none", borderRadius: "8px", cursor: "pointer", fontWeight: "600" }}>🔄 Retry</button></div>
        : (
          <>
            {continueWatching.length > 0 && (
              <div style={{ marginBottom: "24px" }}>
                <h2 style={{ fontSize: "18px", marginBottom: "12px" }}>▶️ Continue Watching</h2>
                <div className="movie-grid" style={{ display: "flex", gap: "12px", overflowX: "auto", paddingBottom: "8px" }}>
                  {continueWatching.map(m => <div key={m.id} onClick={() => setSelectedMovie(m)} style={{ minWidth: "160px", cursor: "pointer", borderRadius: "8px", overflow: "hidden", border: "1px solid var(--border)" }}><img src={m.posterUrl} alt={m.title} style={{ width: "100%", height: "90px", objectFit: "cover" }} /><div style={{ padding: "8px" }}><p style={{ fontSize: "13px", fontWeight: "600", marginBottom: "4px", display: "flex", alignItems: "center", gap: "3px" }}>{m.title}{verifiedCreators[m.creator_id] && <VerifiedBadge size={12} />}</p><div style={{ height: "3px", background: "var(--border)", borderRadius: "2px" }}><div style={{ width: `${m.progress || 0}%`, height: "100%", background: "var(--red)", borderRadius: "2px" }} /></div></div></div>)}
                </div>
              </div>
            )}
            {trendingMovies.length > 0 && (
              <div style={{ marginBottom: "24px" }}>
                <h2 style={{ fontSize: "18px", marginBottom: "12px" }}>🔥 Trending Now</h2>
                <div className="movie-grid" style={{ display: "flex", gap: "12px", overflowX: "auto", paddingBottom: "8px" }}>
                  {trendingMovies.slice(0, 20).map((m, index) => <div key={m.id} onClick={() => setSelectedMovie(m)} style={{ minWidth: "160px", cursor: "pointer", borderRadius: "8px", overflow: "hidden", border: "1px solid var(--border)", background: "var(--card)", position: "relative", transition: "transform 0.2s", flexShrink: 0 }} onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.05)")} onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}>{index < 3 && <span style={{ position: "absolute", top: "8px", left: "8px", background: "var(--red)", color: "white", fontSize: "11px", fontWeight: "700", padding: "2px 8px", borderRadius: "12px", zIndex: 2 }}>#{index + 1} Trending</span>}<div style={{ position: "relative" }}><img src={m.posterUrl} alt={m.title} style={{ width: "100%", height: "180px", objectFit: "cover" }} /><div style={{ position: "absolute", bottom: "8px", right: "8px", background: "rgba(0,0,0,0.7)", color: "white", padding: "2px 8px", borderRadius: "10px", fontSize: "11px" }}>👁️ {m.recentViews} views</div></div><div style={{ padding: "8px" }}><p style={{ fontSize: "14px", fontWeight: "600", marginBottom: "4px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", display: "flex", alignItems: "center", gap: "3px" }}>{m.title}{verifiedCreators[m.creator_id] && <VerifiedBadge size={12} />}</p><p style={{ fontSize: "12px", color: "#888" }}>{m.category}</p></div></div>)}
                </div>
              </div>
            )}
            {Object.keys(moviesByCategory).length === 0 ? <p style={{ textAlign: "center", padding: "40px", color: "#888" }}>No movies found.</p>
            : Object.entries(moviesByCategory).map(([cat, catMovies]) => <div key={cat} style={{ marginBottom: "24px" }}><h2 style={{ fontSize: "18px", marginBottom: "12px" }}>{cat}</h2><div className="movie-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: "12px" }}>{catMovies.map(m => <div key={m.id} style={{ borderRadius: "8px", overflow: "hidden", border: "1px solid var(--border)", background: "var(--card)", cursor: "pointer" }} onClick={() => setSelectedMovie(m)}><div style={{ position: "relative" }}><img src={m.posterUrl} alt={m.title} style={{ width: "100%", height: "180px", objectFit: "cover" }} /><div style={{ position: "absolute", top: "8px", right: "8px", background: "rgba(0,0,0,0.7)", color: "white", padding: "2px 8px", borderRadius: "10px", fontSize: "12px" }}>❤️ {likeCounts[m.id] || 0}</div>{verifiedCreators[m.creator_id] && <div style={{ position: "absolute", top: "8px", left: "8px", background: "rgba(29,161,242,0.9)", borderRadius: "50%", width: "20px", height: "20px", display: "flex", alignItems: "center", justifyContent: "center" }}><VerifiedBadge size={14} /></div>}</div><div style={{ padding: "8px" }}><p style={{ fontSize: "14px", fontWeight: "600", marginBottom: "4px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", display: "flex", alignItems: "center", gap: "3px" }}>{m.title}{verifiedCreators[m.creator_id] && <VerifiedBadge size={12} />}</p><p style={{ fontSize: "12px", color: "#888" }}>{m.category}{verifiedCreators[m.creator_id] && <span style={{ color: "#1DA1F2", marginLeft: "4px" }}>· {verifiedCreators[m.creator_id]}</span>}</p></div></div>)}</div></div>)}
          </>
        )}
      </div>

            {selectedMovie && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.9)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", zIndex: 9999, padding: "16px" }}>
          <button onClick={() => { setSelectedMovie(null); setShowComments(null); setShowTip(false); }} style={{ position: "absolute", top: "16px", right: "16px", background: "var(--red)", color: "white", border: "none", borderRadius: "50%", width: "40px", height: "40px", fontSize: "20px", cursor: "pointer" }}>✕</button>
          <div style={{ maxWidth: "800px", width: "100%" }}>
            <video src={`${STREAM_URL}${encodeURIComponent(selectedMovie.videoUrl)}`} poster={selectedMovie.posterUrl} controls autoPlay style={{ width: "100%", maxHeight: "60vh", borderRadius: "8px", background: "#000" }} onPlay={() => trackView(selectedMovie.id)} onTimeUpdate={(e) => handleTimeUpdate(e, selectedMovie)}>
  <track kind="subtitles" src={`https://api.naijaflix.site/subtitles/${selectedMovie.id}/en.vtt`} srcLang="en" label="English" default />
  <track kind="subtitles" src={`https://api.naijaflix.site/subtitles/${selectedMovie.id}/yo.vtt`} srcLang="yo" label="Yoruba" />
  <track kind="subtitles" src={`https://api.naijaflix.site/subtitles/${selectedMovie.id}/ha.vtt`} srcLang="ha" label="Hausa" />
  <track kind="subtitles" src={`https://api.naijaflix.site/subtitles/${selectedMovie.id}/ig.vtt`} srcLang="ig" label="Igbo" />
  <track kind="subtitles" src={`https://api.naijaflix.site/subtitles/${selectedMovie.id}/fr.vtt`} srcLang="fr" label="French" />
</video>
            <div style={{ marginTop: "12px", display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
              <h2 style={{ fontSize: "18px", flex: 1, display: "flex", alignItems: "center", gap: "6px" }}>{selectedMovie.title}{verifiedCreators[selectedMovie.creator_id] && <VerifiedBadge size={16} />}</h2>
              <button onClick={() => toggleLike(selectedMovie.id)} style={{ padding: "8px 12px", background: likedMovies.includes(selectedMovie.id) ? "var(--red)" : "transparent", color: likedMovies.includes(selectedMovie.id) ? "white" : "var(--text)", border: "1px solid var(--border)", borderRadius: "6px", cursor: "pointer" }}>{likedMovies.includes(selectedMovie.id) ? "❤️" : "🤍"} {likeCounts[selectedMovie.id] || 0}</button>
              <button onClick={() => handleShare(selectedMovie)} style={{ padding: "8px 12px", background: "transparent", color: "var(--text)", border: "1px solid var(--border)", borderRadius: "6px", cursor: "pointer" }}>🔗 Share</button>
              <button onClick={() => handleDownload(selectedMovie)} style={{ padding: "8px 12px", background: "transparent", color: "var(--text)", border: "1px solid var(--border)", borderRadius: "6px", cursor: "pointer" }}>⬇️ Download</button>
              <CastButton videoUrl={`${STREAM_URL}${encodeURIComponent(selectedMovie.videoUrl)}`} />
              <button onClick={() => { showComments === selectedMovie.id ? setShowComments(null) : (setShowComments(selectedMovie.id), fetchComments(selectedMovie.id)); }} style={{ padding: "8px 12px", background: "transparent", color: "var(--text)", border: "1px solid var(--border)", borderRadius: "6px", cursor: "pointer" }}>💬 Comments</button>
              <button onClick={() => setShowTip(!showTip)} style={{ padding: "8px 12px", background: showTip ? "var(--red)" : "transparent", color: showTip ? "white" : "var(--text)", border: "1px solid var(--red)", borderRadius: "6px", cursor: "pointer" }}>💰 Tip Creator</button>
              <button onClick={() => reportMovie(selectedMovie)} style={{ padding: "8px 12px", background: "#ff9800", color: "white", border: "none", borderRadius: "6px", cursor: "pointer" }}>🚨 Report</button>
              {adminKey && <><button onClick={() => approveMovie(selectedMovie.id)} disabled={approveLoading} style={{ padding: "8px 12px", background: "#4caf50", color: "white", border: "none", borderRadius: "6px", cursor: "pointer", opacity: approveLoading ? 0.6 : 1 }}>{approveLoading ? "Approving..." : "✅ Approve"}</button><button onClick={() => handleDelete(selectedMovie.id)} disabled={deleteLoading} style={{ padding: "8px 12px", background: "#f44336", color: "white", border: "none", borderRadius: "6px", cursor: "pointer", opacity: deleteLoading ? 0.6 : 1 }}>{deleteLoading ? "Deleting..." : "🗑️ Delete"}</button></>}
            </div>
            {verifiedCreators[selectedMovie.creator_id] && <div style={{ marginTop: "10px", display: "flex", alignItems: "center", gap: "6px", padding: "8px 12px", background: "var(--bg)", borderRadius: "8px", border: "1px solid var(--border)" }}><VerifiedBadge size={16} /><span style={{ fontSize: "14px", fontWeight: "600", color: "#1DA1F2" }}>{verifiedCreators[selectedMovie.creator_id]}</span><span style={{ fontSize: "12px", color: "#888" }}>· Verified Creator</span></div>}
            <p style={{ marginTop: "8px", fontSize: "14px", color: "#888" }}>{selectedMovie.description}</p>
            <ins className="adsbygoogle" style={{ display: "block", textAlign: "center", marginTop: "12px" }} data-ad-layout="in-article" data-ad-format="fluid" data-ad-client="ca-pub-9990443784312840" data-ad-slot="4823007211"></ins>
            {showTip && (
              <div style={{ marginTop: "16px", background: "var(--card)", borderRadius: "8px", padding: "16px", border: "1px solid var(--border)" }}>
                <h3 style={{ marginBottom: "12px" }}>💰 Tip the Creator</h3>
                <div style={{ display: "flex", gap: "8px", marginBottom: "12px", flexWrap: "wrap" }}>{[200, 500, 1000, 2000].map(amt => <button key={amt} onClick={() => setTipAmount(amt)} style={{ padding: "8px 16px", background: tipAmount === amt ? "var(--red)" : "var(--bg)", color: tipAmount === amt ? "white" : "var(--text)", border: "1px solid var(--border)", borderRadius: "8px", cursor: "pointer", fontWeight: "600" }}>₦{amt}</button>)}</div>
                <button onClick={() => tipCreator(selectedMovie.creator_id, tipAmount, user?.email)} disabled={tipLoading} style={{ width: "100%", padding: "12px", background: "var(--red)", color: "white", border: "none", borderRadius: "8px", cursor: "pointer", fontWeight: "bold", fontSize: "16px", opacity: tipLoading ? 0.6 : 1 }}>{tipLoading ? "Processing..." : `Send ₦${tipAmount} Tip`}</button>
                {!selectedMovie.creator_id && <p style={{ fontSize: "12px", color: "#888", textAlign: "center", marginTop: "8px" }}>This movie has no creator assigned yet.</p>}
              </div>
            )}
            {showComments === selectedMovie.id && (
              <div style={{ marginTop: "16px", background: "var(--card)", borderRadius: "8px", padding: "16px", border: "1px solid var(--border)" }}>
                <h3 style={{ marginBottom: "12px" }}>💬 Comments</h3>
                {user ? <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}><input type="text" placeholder="Write a comment..." value={commentText} onChange={(e) => setCommentText(e.target.value)} style={{ flex: 1, padding: "10px", borderRadius: "6px", border: "1px solid var(--border)", background: "var(--bg)", color: "var(--text)" }} /><button onClick={() => submitComment(selectedMovie.id)} style={{ padding: "10px 16px", background: "var(--red)", color: "white", border: "none", borderRadius: "6px", cursor: "pointer" }}>Post</button></div>
                : <p style={{ fontSize: "13px", color: "#888", marginBottom: "12px" }}>Please login to comment.</p>}
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {(allComments[selectedMovie.id] || []).length === 0 ? <p style={{ fontSize: "13px", color: "#888" }}>No comments yet.</p>
                  : (allComments[selectedMovie.id] || []).map((c, i) => <div key={i} style={{ padding: "10px", background: "var(--bg)", borderRadius: "6px", border: "1px solid var(--border)" }}><div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><span style={{ fontWeight: "600", fontSize: "13px" }}>@{c.username}</span>{adminKey && <button onClick={() => deleteComment(c.id, selectedMovie.id)} style={{ background: "transparent", border: "none", color: "#f44336", cursor: "pointer", fontSize: "12px" }}>🗑️</button>}</div><p style={{ fontSize: "14px", marginTop: "4px" }}>{c.text}</p></div>)}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      {showLive && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.9)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", zIndex: 9999, padding: "16px" }}>
          <button onClick={closeLive} style={{ position: "absolute", top: "16px", right: "16px", background: "var(--red)", color: "white", border: "none", borderRadius: "50%", width: "40px", height: "40px", fontSize: "20px", cursor: "pointer" }}>✕</button>
          <div style={{ maxWidth: "800px", width: "100%" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", marginBottom: "16px" }}>
              <h2 style={{ fontSize: "22px" }}>🔴 NaijaFlix Live</h2>
              {isLive ? <span style={{ background: "#e50914", color: "white", padding: "4px 12px", borderRadius: "4px", fontSize: "13px", fontWeight: "700", display: "flex", alignItems: "center", gap: "6px" }}><span style={{ width: "8px", height: "8px", background: "white", borderRadius: "50%", animation: "pulse 1.5s infinite" }} />LIVE</span>
              : <span style={{ background: "#333", color: "#888", padding: "4px 12px", borderRadius: "4px", fontSize: "13px" }}>Offline</span>}
            </div>
            <div style={{ marginBottom: "12px" }}>
              <p style={{ fontSize: "13px", color: "#888", marginBottom: "6px" }}>📺 Low Latency Player (WHEP)</p>
              <video id="whepPlayer" autoPlay playsinline controls style={{ width: "100%", aspectRatio: "16 / 9", background: "#000", borderRadius: "12px" }} />
              <button onClick={whepPlaying ? stopWhepPlayback : startWhepPlayback} style={{ marginTop: "8px", padding: "10px 24px", background: whepPlaying ? "#333" : "var(--red)", color: "white", border: "none", borderRadius: "8px", cursor: "pointer", fontWeight: "600" }}>{whepPlaying ? "⬛ Stop Playback" : "▶ Start Playback"}</button>
            </div>
            <div style={{ position: "relative", width: "100%", aspectRatio: "16 / 9", background: "#000", borderRadius: "12px", overflow: "hidden" }}>
              <iframe src="https://customer-pg1x47f0xvj6x2nq.cloudflarestream.com/991c73f531564f40e85c1eac9349b3bf/iframe" allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;" allowfullscreen="true" style={{ width: "100%", height: "100%", border: "none" }} />
              {!isLive && !whepPlaying && <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "12px", background: "#111", color: "#888", textAlign: "center" }}><h3 style={{ color: "white" }}>Stream has not started</h3><p style={{ fontSize: "14px" }}>The broadcaster is currently offline</p><button onClick={() => setShowGoLive(!showGoLive)} style={{ background: "var(--red)", color: "white", border: "none", padding: "12px 32px", borderRadius: "8px", fontSize: "16px", fontWeight: "700", cursor: "pointer" }}>Go Live</button></div>}
            </div>
            {isLive && <button onClick={endLive} disabled={endingLive} style={{ marginTop: "16px", width: "100%", padding: "14px", background: "#333", color: "white", border: "none", borderRadius: "8px", fontSize: "16px", fontWeight: "700", cursor: "pointer" }}>{endingLive ? "Ending..." : "⏹ End Live"}</button>}
            {showGoLive && !isLive && (
              <div style={{ marginTop: "16px", background: "var(--card)", borderRadius: "12px", padding: "20px", border: "1px solid var(--border)" }}>
                <div style={{ display: "flex", gap: "8px", marginBottom: "16px" }}>
                  <button onClick={() => setStreamingMode("webcam")} style={{ flex: 1, padding: "12px", background: streamingMode === "webcam" ? "var(--red)" : "var(--bg)", color: streamingMode === "webcam" ? "white" : "var(--text)", border: "1px solid var(--border)", borderRadius: "8px", cursor: "pointer", fontWeight: "600" }}>📷 Webcam</button>
                  <button onClick={() => setStreamingMode("rtmps")} style={{ flex: 1, padding: "12px", background: streamingMode === "rtmps" ? "var(--red)" : "var(--bg)", color: streamingMode === "rtmps" ? "white" : "var(--text)", border: "1px solid var(--border)", borderRadius: "8px", cursor: "pointer", fontWeight: "600" }}>📱 Phone / OBS</button>
                </div>
                {streamingMode === "webcam" && (
                  <div>
                    {!webcamReady && !whipStreaming && <button onClick={startWebcam} style={{ width: "100%", padding: "14px", background: "var(--red)", color: "white", border: "none", borderRadius: "8px", fontSize: "16px", fontWeight: "700", cursor: "pointer", marginBottom: "12px" }}>📷 Go Live from Webcam</button>}
                    {webcamReady && !whipStreaming && <><video autoPlay muted playsinline ref={webcamVideoRef} style={{ width: "100%", borderRadius: "8px", marginBottom: "12px" }} /><button onClick={startWhipStreaming} style={{ width: "100%", padding: "14px", background: "#e3342f", color: "white", border: "none", borderRadius: "8px", fontSize: "16px", fontWeight: "700", cursor: "pointer", marginBottom: "12px" }}>🔴 Start Streaming</button></>}
                    {whipStreaming && <button onClick={stopWhipStreaming} style={{ width: "100%", padding: "14px", background: "#333", color: "white", border: "none", borderRadius: "8px", fontSize: "16px", fontWeight: "700", cursor: "pointer", marginBottom: "12px" }}>⬛ Stop Streaming</button>}
                    {webcamStatus && <p style={{ fontSize: "14px", color: webcamStatus.includes("LIVE") ? "#e50914" : webcamStatus.includes("❌") ? "#f44336" : "#888", textAlign: "center", padding: "10px", background: "var(--bg)", borderRadius: "8px" }}>{webcamStatus}</p>}
                    <p style={{ fontSize: "12px", color: "#888", textAlign: "center", marginTop: "8px" }}>Webcam streaming uses WHIP/WebRTC for sub-second latency.</p>
                  </div>
                )}
                {streamingMode === "rtmps" && (
                  <div>
                    <h3 style={{ marginBottom: "12px" }}>📱 Phone Streaming Setup</h3>
                    <div style={{ marginBottom: "12px" }}><p style={{ fontSize: "13px", color: "#888", marginBottom: "4px" }}>RTMPS URL (Server)</p><div style={{ display: "flex", gap: "8px" }}><input type="text" value="rtmps://live.cloudflare.com:443/live/" readOnly style={{ flex: 1, background: "var(--bg)", border: "1px solid var(--border)", color: "var(--text)", padding: "10px", borderRadius: "6px", fontFamily: "monospace" }} /><button onClick={() => { navigator.clipboard.writeText("rtmps://live.cloudflare.com:443/live/"); alert("Copied!"); }} style={{ padding: "10px 14px", background: "var(--bg)", color: "var(--text)", border: "1px solid var(--border)", borderRadius: "6px", cursor: "pointer" }}>Copy</button></div></div>
                    <div style={{ marginBottom: "12px" }}><p style={{ fontSize: "13px", color: "#888", marginBottom: "4px" }}>Stream Key</p><div style={{ display: "flex", gap: "8px" }}><input type="text" value={STREAM_KEY} readOnly style={{ flex: 1, background: "var(--bg)", border: "1px solid var(--border)", color: "var(--text)", padding: "10px", borderRadius: "6px", fontFamily: "monospace" }} /><button onClick={() => { navigator.clipboard.writeText(STREAM_KEY); alert("Copied!"); }} style={{ padding: "10px 14px", background: "var(--bg)", color: "var(--text)", border: "1px solid var(--border)", borderRadius: "6px", cursor: "pointer" }}>Copy</button></div></div>
                    <div style={{ fontSize: "13px", color: "#888", lineHeight: 1.6, padding: "12px", background: "var(--bg)", borderRadius: "8px" }}><strong>How to go live:</strong><br />1. Install Larix Broadcaster (iOS / Android)<br />2. Open app → Settings → Destinations → Add<br />3. Choose <strong>Custom RTMPS</strong><br />4. Paste the URL and Stream Key above<br />5. Press the <strong>red circle</strong> to start broadcasting<br />6. Your stream appears here automatically</div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
      {showChat && (
        <div style={{ position: "fixed", bottom: 0, right: 0, width: "340px", maxHeight: "480px", background: "var(--card)", border: "1px solid var(--border)", borderRadius: "12px 12px 0 0", display: "flex", flexDirection: "column", zIndex: 9998, boxShadow: "0 -4px 20px rgba(0,0,0,0.3)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", borderBottom: "1px solid var(--border)" }}>
            <span style={{ fontWeight: "700", fontSize: "15px" }}>💬 Live Chat</span>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span style={{ fontSize: "12px", color: chatConnected ? "#4CAF50" : "#f44336", display: "flex", alignItems: "center", gap: "4px" }}>
                <span style={{ width: "8px", height: "8px", background: chatConnected ? "#4CAF50" : "#f44336", borderRadius: "50%" }} />
                {chatConnected ? `${onlineCount} online` : "Reconnecting..."}
                {!chatConnected && reconnectAttemptsRef.current >= 10 && <button onClick={connectChat} style={{ marginLeft: "6px", padding: "2px 8px", fontSize: "11px", background: "var(--red)", color: "white", border: "none", borderRadius: "4px", cursor: "pointer" }}>Retry</button>}
              </span>
              <button onClick={() => { setShowChat(false); disconnectChat(); }} style={{ background: "transparent", border: "none", color: "#888", cursor: "pointer", fontSize: "18px" }}>✕</button>
            </div>
          </div>
          <div ref={chatMessagesRef} style={{ flex: 1, overflowY: "auto", padding: "12px", display: "flex", flexDirection: "column", gap: "8px" }}>
            {chatMessages.length === 0 ? (
              <p style={{ color: "#888", fontSize: "13px", textAlign: "center", marginTop: "20px" }}>No messages yet. Say hi! 👋<br /><span style={{ fontSize: "11px" }}>Tap a user's avatar to view their profile.</span></p>
            ) : (
              chatMessages.map((msg, i) => (
                <div key={msg.id || i} style={{ display: "flex", gap: "8px", flexDirection: msg.username === user?.username ? "row-reverse" : "row" }}>
                  {msg.avatar ? (
                    <img src={msg.avatar} alt="" onClick={() => viewUserProfile(msg.username, msg.avatar)} title={`View @${msg.username}'s profile`} style={{ width: "28px", height: "28px", borderRadius: "50%", objectFit: "cover", flexShrink: 0, cursor: "pointer", border: msg.username === user?.username ? "2px solid var(--red)" : "2px solid transparent", transition: "transform 0.15s" }} onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.15)")} onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")} />
                  ) : (
                    <div onClick={() => viewUserProfile(msg.username, "")} title={`View @${msg.username}'s profile`} style={{ width: "28px", height: "28px", borderRadius: "50%", background: "var(--bg)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "14px", flexShrink: 0, cursor: "pointer", border: msg.username === user?.username ? "2px solid var(--red)" : "2px solid transparent", transition: "transform 0.15s" }} onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.15)")} onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}>👤</div>
                  )}
                  <div style={{ maxWidth: "220px" }}>
                    <span style={{ fontSize: "11px", color: "#888", display: "inline-flex", alignItems: "center", gap: "3px" }}>@{msg.username}{isVerifiedUser(msg.username) && <VerifiedBadge size={11} />}</span>
                    {msg.isVoice && msg.audio ? (
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", padding: "10px 12px", borderRadius: "12px", background: msg.username === user?.username ? "var(--red)" : "var(--bg)", color: msg.username === user?.username ? "white" : "var(--text)" }}>
                        <button onClick={() => { const el = document.getElementById(`voice-${msg.id || i}`); if (el) { if (playingId === (msg.id || i)) { el.pause(); setPlayingId(null); } else { if (playingVoiceId.current) { const prev = document.getElementById(`voice-${playingVoiceId.current}`); if (prev) prev.pause(); } el.play(); setPlayingId(msg.id || i); playingVoiceId.current = msg.id || i; } } }} style={{ background: msg.username === user?.username ? "rgba(255,255,255,0.2)" : "var(--red)", color: "white", border: "none", borderRadius: "50%", width: "32px", height: "32px", cursor: "pointer", fontSize: "14px", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>{playingId === (msg.id || i) ? "⏸️" : "▶️"}</button>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "12px", opacity: 0.8 }}>{msg.isFile ? `📎 ${msg.fileName || "Audio file"}` : <>🎤 Voice note{msg.duration > 0 && <span>· {formatDuration(msg.duration)}</span>}</>}</div>
                          <div style={{ display: "flex", gap: "2px", alignItems: "center", height: "20px", marginTop: "4px" }}>{[3, 8, 5, 12, 7, 15, 4, 10, 6, 13, 5, 9, 3, 11, 6, 8, 4, 12, 5, 7].map((h, idx) => <div key={idx} style={{ width: "2px", height: `${h}px`, background: msg.username === user?.username ? "rgba(255,255,255,0.5)" : "var(--red)", borderRadius: "1px" }} />)}</div>
                        </div>
                        <audio id={`voice-${msg.id || i}`} src={msg.audio} preload="none" onEnded={() => { setPlayingId(null); if (playingVoiceId.current === (msg.id || i)) playingVoiceId.current = null; }} style={{ display: "none" }} />
                      </div>
                    ) : (
                      <p style={{ fontSize: "14px", padding: "8px 12px", borderRadius: "12px", background: msg.username === user?.username ? "var(--red)" : "var(--bg)", color: msg.username === user?.username ? "white" : "var(--text)", wordBreak: "break-word" }}>{msg.text}</p>
                    )}
                    {(msg.username === user?.username || adminKey) && msg.id && <button onClick={() => deleteChatMessage(msg.id)} style={{ background: "transparent", border: "none", color: "#f44336", cursor: "pointer", fontSize: "11px", padding: "2px 4px", marginTop: "2px" }}>🗑️ Delete</button>}
                    {!msg.isVoice && <button onClick={() => copyMessage(msg)} style={{ background: "transparent", border: "none", color: copiedMsgId === msg.id ? "#4CAF50" : "#888", cursor: "pointer", fontSize: "11px", padding: "2px 4px", marginTop: "2px" }}>{copiedMsgId === msg.id ? "✅ Copied" : "📋 Copy"}</button>}
                  </div>
                </div>
              ))
            )}
          </div>
          {isRecording && (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 16px", background: "rgba(229,9,20,0.1)", borderTop: "1px solid var(--border)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}><span style={{ width: "10px", height: "10px", background: "#e50914", borderRadius: "50%", animation: "pulse 1s infinite" }} /><span style={{ fontSize: "13px", fontWeight: "600", color: "#e50914" }}>Recording... {formatDuration(recordingTime)}</span></div>
              <div style={{ display: "flex", gap: "8px" }}><button onClick={cancelVoiceNote} style={{ padding: "6px 12px", background: "#333", color: "white", border: "none", borderRadius: "6px", cursor: "pointer", fontSize: "12px" }}>✕ Cancel</button><button onClick={stopVoiceNote} style={{ padding: "6px 12px", background: "var(--red)", color: "white", border: "none", borderRadius: "6px", cursor: "pointer", fontSize: "12px", fontWeight: "600" }}>➤ Send</button></div>
            </div>
          )}
          {voiceNoteSending && !isRecording && <div style={{ padding: "10px 16px", textAlign: "center", background: "rgba(229,9,20,0.1)", borderTop: "1px solid var(--border)" }}><span style={{ fontSize: "13px", color: "#e50914" }}>📤 Sending voice note...</span></div>}
          {user ? (
            <div style={{ display: "flex", gap: "8px", padding: "12px", borderTop: "1px solid var(--border)" }}>
              <input type="text" placeholder="Type a message..." value={chatInput} onChange={(e) => setChatInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") sendChatMessage(); }} disabled={isRecording} style={{ flex: 1, padding: "10px", borderRadius: "20px", border: "1px solid var(--border)", background: "var(--bg)", color: "var(--text)", opacity: isRecording ? 0.5 : 1 }} />
              <button onClick={isRecording ? stopVoiceNote : startVoiceNote} disabled={voiceNoteSending} title={isRecording ? "Stop & send" : "Record voice note"} style={{ padding: "10px 14px", background: isRecording ? "#e50914" : "var(--bg)", color: isRecording ? "white" : "var(--text)", border: "1px solid " + (isRecording ? "#e50914" : "var(--border)"), borderRadius: "50%", cursor: "pointer", fontSize: "16px", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", width: "40px", height: "40px", opacity: voiceNoteSending ? 0.5 : 1 }}>{isRecording ? "⏹️" : "🎤"}</button>
              <label title="Send audio file (MP3, WAV, OGG, M4A)" style={{ padding: "10px 14px", background: "var(--bg)", color: "var(--text)", border: "1px solid var(--border)", borderRadius: "50%", cursor: "pointer", fontSize: "16px", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", width: "40px", height: "40px", opacity: voiceNoteSending ? 0.5 : 1 }}>🎵<input type="file" accept="audio/*" onChange={sendChatAudioFile} disabled={voiceNoteSending || isRecording} style={{ display: "none" }} /></label>
              <button onClick={sendChatMessage} disabled={isRecording} style={{ padding: "10px 16px", background: "var(--red)", color: "white", border: "none", borderRadius: "20px", cursor: "pointer", fontWeight: "600", opacity: isRecording ? 0.5 : 1 }}>Send</button>
            </div>
          ) : <div style={{ padding: "12px", textAlign: "center", borderTop: "1px solid var(--border)" }}><p style={{ fontSize: "13px", color: "#888" }}>Please login to chat</p></div>}
        </div>
      )}

      {/* PRIVATE 1-ON-1 CHAT MODAL */}
      {showPrivateChat && privateChatUser && (
        <div style={{ position: "fixed", bottom: 0, right: "20px", width: "340px", maxHeight: "500px", background: "var(--card)", border: "1px solid var(--border)", borderRadius: "12px 12px 0 0", display: "flex", flexDirection: "column", zIndex: 10000, boxShadow: "0 -4px 20px rgba(0,0,0,0.4)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", borderBottom: "1px solid var(--border)", background: "rgba(29,161,242,0.05)", borderRadius: "12px 12px 0 0" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              {privateChatUser.avatar ? <img src={privateChatUser.avatar} alt="" style={{ width: "32px", height: "32px", borderRadius: "50%", objectFit: "cover" }} /> : <div style={{ width: "32px", height: "32px", borderRadius: "50%", background: "var(--bg)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "16px" }}>👤</div>}
              <div>
                <span style={{ fontWeight: "700", fontSize: "15px" }}>@{privateChatUser.username}</span>
                <div style={{ display: "flex", alignItems: "center", gap: "4px" }}><span style={{ width: "7px", height: "7px", background: privateConnected ? "#4CAF50" : "#f44336", borderRadius: "50%" }} /><span style={{ fontSize: "11px", color: privateConnected ? "#4CAF50" : "#f44336" }}>{privateConnected ? "Connected" : "Connecting..."}</span></div>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center" }}>
              <button onClick={() => setShowBlockConfirm(true)} title="Block user" style={{ background: "transparent", border: "none", color: "#f44336", cursor: "pointer", fontSize: "16px", marginRight: "4px" }}>🚫</button>
              <button onClick={closePrivateChat} style={{ background: "transparent", border: "none", color: "#888", cursor: "pointer", fontSize: "18px" }}>✕</button>
            </div>
          </div>
          <div ref={privateMessagesRef} style={{ flex: 1, overflowY: "auto", padding: "12px", display: "flex", flexDirection: "column", gap: "8px", minHeight: "200px" }}>
            {privateMessages.length === 0 ? (
              <p style={{ color: "#888", fontSize: "13px", textAlign: "center", marginTop: "20px" }}>🔒 Private chat with @{privateChatUser.username}<br /><span style={{ fontSize: "11px" }}>Messages are only seen by you two.</span></p>
            ) : (
              privateMessages.map((msg, i) => (
                <div key={msg.id || i} style={{ display: "flex", gap: "8px", flexDirection: msg.username === user?.username ? "row-reverse" : "row" }}>
                  {msg.isSystem ? (
                    <div style={{ width: "100%", textAlign: "center" }}><span style={{ fontSize: "11px", color: "#888", fontStyle: "italic" }}>{msg.text}</span></div>
                  ) : (
                    <>
                      {msg.avatar ? <img src={msg.avatar} alt="" style={{ width: "24px", height: "24px", borderRadius: "50%", objectFit: "cover", flexShrink: 0 }} /> : <div style={{ width: "24px", height: "24px", borderRadius: "50%", background: "var(--bg)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "12px", flexShrink: 0 }}>👤</div>}
                      <div style={{ maxWidth: "220px" }}>
                        <span style={{ fontSize: "11px", color: "#888", display: "inline-flex", alignItems: "center", gap: "3px" }}>@{msg.username}{isVerifiedUser(msg.username) && <VerifiedBadge size={11} />}</span>
                        {msg.isVoice && msg.audio ? (
                          <div style={{ display: "flex", alignItems: "center", gap: "8px", padding: "10px 12px", borderRadius: "12px", background: msg.username === user?.username ? "#1DA1F2" : "var(--bg)", color: msg.username === user?.username ? "white" : "var(--text)" }}>
                            <button onClick={() => { const el = document.getElementById(`pvoice-${msg.id || i}`); if (el) { if (playingId === `p${msg.id || i}`) { el.pause(); setPlayingId(null); } else { el.play(); setPlayingId(`p${msg.id || i}`); } } }} style={{ background: msg.username === user?.username ? "rgba(255,255,255,0.2)" : "#1DA1F2", color: "white", border: "none", borderRadius: "50%", width: "28px", height: "28px", cursor: "pointer", fontSize: "12px", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>{playingId === `p${msg.id || i}` ? "⏸️" : "▶️"}</button>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "11px", opacity: 0.8 }}>{msg.isFile ? `📎 ${msg.fileName || "Audio file"}` : <>🎤 Voice note{msg.duration > 0 && <span>· {formatDuration(msg.duration)}</span>}</>}</div>
                              <div style={{ display: "flex", gap: "2px", alignItems: "center", height: "18px", marginTop: "4px" }}>{[3, 8, 5, 12, 7, 15, 4, 10, 6, 13, 5, 9, 3, 11, 6, 8].map((h, idx) => <div key={idx} style={{ width: "2px", height: `${h}px`, background: msg.username === user?.username ? "rgba(255,255,255,0.5)" : "#1DA1F2", borderRadius: "1px" }} />)}</div>
                            </div>
                            <audio id={`pvoice-${msg.id || i}`} src={msg.audio} preload="none" onEnded={() => setPlayingId(null)} style={{ display: "none" }} />
                          </div>
                        ) : (
                          <p style={{ fontSize: "14px", padding: "8px 12px", borderRadius: "12px", background: msg.username === user?.username ? "#1DA1F2" : "var(--bg)", color: msg.username === user?.username ? "white" : "var(--text)", wordBreak: "break-word" }}>{msg.text}</p>
                        )}
                        {!msg.isVoice && !msg.isSystem && (
                          <button onClick={() => copyMessage(msg)} style={{ background: "transparent", border: "none", color: copiedMsgId === msg.id ? "#4CAF50" : "#888", cursor: "pointer", fontSize: "11px", padding: "2px 4px", marginTop: "2px" }}>
                            {copiedMsgId === msg.id ? "✅ Copied" : "📋 Copy"}
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </div>
              ))
            )}
          </div>
          {user ? (
            <div style={{ display: "flex", gap: "8px", padding: "12px", borderTop: "1px solid var(--border)" }}>
              <input type="text" placeholder="Type a private message..." value={privateInput} onChange={(e) => setPrivateInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") sendPrivateMessage(); }} style={{ flex: 1, padding: "10px", borderRadius: "20px", border: "1px solid var(--border)", background: "var(--bg)", color: "var(--text)" }} />
              <button onClick={sendPrivateVoiceNote} title="Record voice note" style={{ padding: "10px 14px", background: "var(--bg)", color: "var(--text)", border: "1px solid var(--border)", borderRadius: "50%", cursor: "pointer", fontSize: "16px", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", width: "40px", height: "40px" }}>🎤</button>
              <label title="Send audio file (MP3, WAV, OGG, M4A)" style={{ padding: "10px 14px", background: "var(--bg)", color: "var(--text)", border: "1px solid var(--border)", borderRadius: "50%", cursor: "pointer", fontSize: "16px", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", width: "40px", height: "40px" }}>🎵<input type="file" accept="audio/*" onChange={sendPrivateAudioFile} style={{ display: "none" }} /></label>
              <button onClick={sendPrivateMessage} style={{ padding: "10px 16px", background: "#1DA1F2", color: "white", border: "none", borderRadius: "20px", cursor: "pointer", fontWeight: "600" }}>Send</button>
            </div>
          ) : <div style={{ padding: "12px", textAlign: "center", borderTop: "1px solid var(--border)" }}><p style={{ fontSize: "13px", color: "#888" }}>Please login to chat</p></div>}
        </div>
      )}

      {/* BLOCK CONFIRMATION MODAL */}
      {showBlockConfirm && privateChatUser && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 10001 }}>
          <div style={{ background: "var(--card)", borderRadius: "12px", padding: "24px", maxWidth: "320px", width: "90%", border: "1px solid var(--border)", textAlign: "center" }}>
            <h3 style={{ marginBottom: "12px" }}>🚫 Block @{privateChatUser.username}?</h3>
            <p style={{ fontSize: "13px", color: "#888", marginBottom: "16px" }}>They won't be able to send you messages or open a private chat with you.</p>
            <div style={{ display: "flex", gap: "8px" }}>
              <button onClick={() => setShowBlockConfirm(false)} style={{ flex: 1, padding: "12px", background: "transparent", color: "var(--text)", border: "1px solid var(--border)", borderRadius: "8px", cursor: "pointer" }}>Cancel</button>
              <button onClick={blockUser} style={{ flex: 1, padding: "12px", background: "#f44336", color: "white", border: "none", borderRadius: "8px", cursor: "pointer", fontWeight: "600" }}>Block</button>
            </div>
          </div>
        </div>
      )}

      <div style={{ textAlign: "center", padding: "20px", fontSize: "13px", color: "#888" }}>© 2027 NaijaFlix. All rights reserved.</div>
    </div>
    </ErrorBoundary>
  );
}

export default App;
