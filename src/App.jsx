import React, { useState, useRef, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { Mic, Heart, Save, BookOpen, Activity, AlertCircle } from 'lucide-react';
import axios from 'axios';

// --- STYLES (Standard CSS) ---
const styles = {
  container: {
    fontFamily: 'Helvetica, Arial, sans-serif',
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f8f9fa',
    color: '#333',
    padding: '20px',
  },
  card: {
    backgroundColor: 'white',
    padding: '40px',
    borderRadius: '20px',
    boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
    maxWidth: '500px',
    width: '100%',
    textAlign: 'center',
  },
  title: {
    fontSize: '2rem',
    fontWeight: 'bold',
    color: '#4f46e5', // Indigo color
    marginBottom: '20px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '10px',
  },
  inputGroup: {
    marginBottom: '20px',
    textAlign: 'left',
  },
  label: {
    display: 'block',
    marginBottom: '8px',
    fontWeight: 'bold',
    fontSize: '0.9rem',
    color: '#555',
  },
  input: {
    width: '100%',
    padding: '12px',
    fontSize: '1rem',
    borderRadius: '8px',
    border: '1px solid #ddd',
    boxSizing: 'border-box',
  },
  textarea: {
    width: '100%',
    padding: '12px',
    fontSize: '1rem',
    borderRadius: '8px',
    border: '1px solid #ddd',
    minHeight: '100px',
    boxSizing: 'border-box',
  },
  button: {
    width: '100%',
    padding: '15px',
    backgroundColor: '#4f46e5',
    color: 'white',
    border: 'none',
    borderRadius: '10px',
    fontSize: '1.1rem',
    fontWeight: 'bold',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '10px',
    transition: 'background 0.3s',
  },
  bigButton: {
    width: '200px',
    height: '200px',
    borderRadius: '50%',
    border: 'none',
    color: 'white',
    fontSize: '1.2rem',
    fontWeight: 'bold',
    cursor: 'pointer',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 10px 30px rgba(0,0,0,0.2)',
    transition: 'transform 0.2s',
  },
  listening: {
    backgroundColor: '#ef4444', // Red
    transform: 'scale(1.1)',
  },
  idle: {
    backgroundColor: '#10b981', // Green
  },
  statusText: {
    marginTop: '30px',
    fontSize: '1.1rem',
    color: '#666',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  aiResponse: {
    fontSize: '1.5rem',
    marginBottom: '40px',
    minHeight: '80px',
    color: '#333',
    lineHeight: '1.4',
  },
  link: {
    marginTop: '30px',
    display: 'block',
    color: '#888',
    textDecoration: 'none',
    fontSize: '0.9rem',
  }
};

// --- COMPONENT 1: CAREGIVER PORTAL ---
const CaregiverView = () => {
  const [category, setCategory] = useState("Family");
  const [text, setText] = useState("");
  const [status, setStatus] = useState("");

  const handleSave = async () => {
    setStatus("Backend update required: HTTP endpoints missing.");
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.title}>
          <BookOpen size={32} /> Caregiver Portal
        </div>

        <div style={{marginBottom: '20px', padding: '10px', backgroundColor: '#fff3cd', borderRadius: '8px', fontSize: '0.9rem'}}>
            <AlertCircle size={16} style={{display:'inline', marginRight:'5px'}}/>
            <strong>Note:</strong> Memories require HTTP endpoints in backend.
        </div>

        <div style={styles.inputGroup}>
          <label style={styles.label}>Category</label>
          <select 
            style={styles.input} 
            value={category} 
            onChange={(e) => setCategory(e.target.value)}
          >
            <option>Family</option>
            <option>Routine</option>
            <option>Location</option>
            <option>Medical</option>
          </select>
        </div>

        <div style={styles.inputGroup}>
          <label style={styles.label}>Fact / Memory</label>
          <textarea 
            style={styles.textarea}
            placeholder="e.g. Grandson Rahul plays cricket..."
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </div>

        <button style={styles.button} onClick={handleSave}>
          <Save size={20} /> Save Memory
        </button>

        {status && <p style={{color: status.includes('Error') || status.includes('required') ? 'red' : 'green', marginTop: '15px'}}>{status}</p>}
        
        <Link to="/" style={styles.link}>Switch to Patient App</Link>
      </div>
    </div>
  );
};

// --- COMPONENT 2: PATIENT APP (WebSocket Enabled) ---
const PatientView = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [aiText, setAiText] = useState("");
  const [statusMsg, setStatusMsg] = useState("Connecting...");
  const [isConnected, setIsConnected] = useState(false);
  
  const websocketRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  // AudioContext for robust playback
  const audioContextRef = useRef(null);

  // 1. Setup WebSocket on Load
  useEffect(() => {
    // Initialize Audio Context (must happen after user interaction usually, but we prep it here)
    audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();

    const ws = new WebSocket("ws://127.0.0.1:8000/ws/voice");
    websocketRef.current = ws;
    
    // Explicitly set binary type to blob to handle audio correctly
    ws.binaryType = "blob";

    let pingInterval;

    ws.onopen = () => {
      console.log("WebSocket Connected");
      setIsConnected(true);
      setStatusMsg("Hold to Talk");

      // Setup Keep-Alive Ping (every 30 seconds)
      pingInterval = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          console.log("Sending Keep-Alive Ping");
          ws.send(JSON.stringify({ type: "ping" }));
        }
      }, 30000);
    };

    ws.onclose = (event) => {
      console.log("WebSocket Disconnected", event.code, event.reason);
      setIsConnected(false);
      setStatusMsg("Disconnected");
      clearInterval(pingInterval);
    };

    ws.onerror = (error) => {
      console.error("WebSocket Error:", error);
    };

    ws.onmessage = async (event) => {
      // --- HANDLE BINARY (AUDIO) ---
      if (event.data instanceof Blob) {
        console.log("Received Audio Blob. Size:", event.data.size, "bytes");
        
        if (event.data.size < 100) {
            console.warn("Audio file too small! Likely empty or corrupt.");
            return;
        }

        try {
          // Force blob to be treated as WAV
          const wavBlob = new Blob([event.data], { type: 'audio/wav' });
          const arrayBuffer = await wavBlob.arrayBuffer();
          
          // Use AudioContext to Decode (Better than new Audio())
          // This will throw a clear error if the format is wrong
          const audioBuffer = await audioContextRef.current.decodeAudioData(arrayBuffer);
          
          // Create Source
          const source = audioContextRef.current.createBufferSource();
          source.buffer = audioBuffer;
          source.connect(audioContextRef.current.destination);
          
          setStatusMsg("Speaking...");
          source.start(0);
          
          source.onended = () => {
            setStatusMsg("Hold to Talk");
          };

        } catch (e) {
          console.error("Audio Decoding Failed! Is the backend sending a valid WAV?", e);
          setStatusMsg("Audio Error");
        }
      } 
      // --- HANDLE TEXT (JSON) ---
      else {
        try {
          const msg = JSON.parse(event.data);
          console.log("Received JSON:", msg);
          
          if (msg.type === "session_welcome") {
             console.log("Session ID:", msg.sessionId);
          } else if (msg.type === "transcript") {
             setAiText(msg.text); 
          } else if (msg.type === "session_reset") {
             setAiText("Session reset.");
          } else if (msg.type === "pong") {
             console.log("Pong received");
          } else if (msg.text) {
             setAiText(msg.text);
          }
        } catch (e) {
          console.error("Error parsing WS message", e);
        }
      }
    };

    return () => {
      clearInterval(pingInterval);
      if (ws.readyState === WebSocket.OPEN) {
        ws.close();
      }
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, []);

  const startRecording = async () => {
    if (!isConnected) return;
    
    // Resume Audio Context (Browsers suspend it until user interaction)
    if (audioContextRef.current && audioContextRef.current.state === 'suspended') {
      await audioContextRef.current.resume();
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorderRef.current.onstop = sendAudio;
      mediaRecorderRef.current.start();
      
      setIsRecording(true);
      setStatusMsg("Listening...");
    } catch (err) {
      alert("Microphone access denied! Please check your browser settings.");
      console.error(err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setStatusMsg("Thinking...");
    }
  };

  const sendAudio = () => {
    if (websocketRef.current && websocketRef.current.readyState === WebSocket.OPEN) {
      const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
      websocketRef.current.send(audioBlob);
    } else {
      setStatusMsg("Connection Error");
      console.error("Cannot send audio: WebSocket is not open.");
    }
  };

  return (
    <div style={{...styles.container, backgroundColor: '#fffbe6'}}> 
      
      <div style={{...styles.title, color: '#d97706'}}>
        <Heart size={32} fill="currentColor" /> Memoria
      </div>

      <div style={styles.aiResponse}>
        {aiText || (isConnected ? "I am here for you." : "Connecting to brain...")}
      </div>

      <button
        style={{
          ...styles.bigButton,
          ...(isRecording ? styles.listening : styles.idle),
          opacity: isConnected ? 1 : 0.5,
          cursor: isConnected ? 'pointer' : 'not-allowed'
        }}
        onMouseDown={startRecording}
        onMouseUp={stopRecording}
        onTouchStart={startRecording} // Mobile support
        onTouchEnd={stopRecording}    // Mobile support
        disabled={!isConnected}
      >
        <Mic size={48} />
        <span style={{marginTop: '10px'}}>
          {isRecording ? "Release" : "Hold"}
        </span>
      </button>

      <div style={styles.statusText}>
        <Activity size={20} /> {statusMsg}
      </div>

      <Link to="/caregiver" style={{...styles.link, position: 'absolute', bottom: '20px'}}>
        Admin Login
      </Link>
    </div>
  );
};

// --- MAIN ROUTER ---
function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<PatientView />} />
        <Route path="/caregiver" element={<CaregiverView />} />
      </Routes>
    </Router>
  );
}

export default App;