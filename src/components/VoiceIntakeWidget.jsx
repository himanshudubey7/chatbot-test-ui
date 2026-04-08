import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';

// Connect to your NEW microservice on port 5001
const SOCKET_URL = 'http://localhost:5001';
const socket = io(SOCKET_URL);

const VoiceIntakeWidget = ({ donorId }) => {
    const [language, setLanguage] = useState('English');
  const [chatHistory, setChatHistory] = useState([
    { sender: 'bot', text: "Hi! What would you like to donate today? (e.g., 'I have 50 servings of fresh biryani that expires in 4 hours')" }
  ]);
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [inputText, setInputText] = useState('');
  
  const audioPlayerRef = useRef(null);

  useEffect(() => {
    // 1. Listen for the text reply from Gemini
    socket.on('intake_text_reply', (data) => {
      setChatHistory((prev) => [...prev, { sender: 'bot', text: data.text }]);
      setIsProcessing(false);
    });

    // 2. Listen for the audio reply from ElevenLabs
    socket.on('intake_audio_reply', (data) => {
      try {
        const audioBlob = new Blob([data.audio], { type: 'audio/mpeg' });
        const audioUrl = URL.createObjectURL(audioBlob);
        if (audioPlayerRef.current) {
          audioPlayerRef.current.src = audioUrl;
          audioPlayerRef.current.play().catch(e => console.error("Autoplay blocked:", e));
        }
      } catch (error) {
        console.error("Audio playback failed:", error);
      }
    });

    // 3. Handle Errors
    socket.on('intake_error', (data) => {
      setChatHistory((prev) => [...prev, { sender: 'bot', text: `❌ ${data.message}` }]);
      setIsProcessing(false);
    });

    return () => {
      socket.off('intake_text_reply');
      socket.off('intake_audio_reply');
      socket.off('intake_error');
    };
  }, []);

  const sendDataToAI = (textToSend) => {
    if (!textToSend.trim()) return;

    setChatHistory((prev) => [...prev, { sender: 'user', text: textToSend }]);
    setIsProcessing(true);

    socket.emit('start_intake', {
      donorId: donorId,
      userMessage: textToSend,
      preferredLanguage: language // NEW: Tell the backend which language to use
    });
    
    setInputText('');
  };

  // --- NATIVE BROWSER SPEECH TO TEXT ---
 const handleMicrophoneClick = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    // ...
    const recognition = new SpeechRecognition();
    
    // NEW: Switch browser mic language based on dropdown
    recognition.lang = language === 'Hindi' ? 'hi-IN' : 'en-US'; 
    recognition.interimResults = false;
    // ...

    recognition.onstart = () => setIsListening(true);
    
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      sendDataToAI(transcript); // Automatically send when they stop talking
    };

    recognition.onerror = (event) => console.error("Microphone error:", event.error);
    recognition.onend = () => setIsListening(false);

    recognition.start();
  };

  return (
    <div style={{ border: '2px solid #28A745', padding: '20px', borderRadius: '15px', width: '400px', backgroundColor: 'white', boxShadow: '0 8px 20px rgba(40,167,69,0.1)' }}>
      <h3 style={{ marginTop: 0, color: '#28A745', textAlign: 'center' }}>🎙️ AI Donation Intake</h3>
      <p style={{ textAlign: 'center', fontSize: '14px', color: '#666', marginBottom: '20px' }}>
        Don't type. Just tell us what you have.
      </p>
     <p style={{ textAlign: 'center', fontSize: '14px', color: '#666', marginBottom: '10px' }}>
        Don't type. Just tell us what you have.
      </p>

      {/* NEW: LANGUAGE SELECTOR */}
      <select 
        value={language} 
        onChange={(e) => setLanguage(e.target.value)}
        style={{ width: '100%', marginBottom: '15px', padding: '10px', borderRadius: '10px', border: '1px solid #ccc' }}
      >
        <option value="English">English</option>
        <option value="Hindi">हिंदी (Hindi)</option>
      </select>

      {/* CHAT DISPLAY */}
      {/* CHAT DISPLAY */}
      <div style={{ height: '250px', overflowY: 'auto', marginBottom: '15px', backgroundColor: '#f9f9f9', padding: '15px', borderRadius: '10px' }}>
        {chatHistory.map((msg, index) => (
          <div key={index} style={{ textAlign: msg.sender === 'user' ? 'right' : 'left', margin: '8px 0' }}>
            <span style={{ 
              backgroundColor: msg.sender === 'user' ? '#007BFF' : '#E0E0E0', 
              color: msg.sender === 'user' ? 'white' : 'black',
              padding: '10px 14px', 
              borderRadius: '15px', 
              display: 'inline-block',
              maxWidth: '85%',
              wordWrap: 'break-word'
            }}>
              {msg.text}
            </span>
          </div>
        ))}
        {isProcessing && <div style={{ color: '#888', fontStyle: 'italic', fontSize: '0.9em' }}>AI is extracting data...</div>}
      </div>

      {/* INPUT AREA */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {/* GIANT MICROPHONE BUTTON */}
        <button 
          onClick={handleMicrophoneClick}
          style={{ 
            padding: '15px', 
            backgroundColor: isListening ? '#dc3545' : '#28A745', 
            color: 'white', 
            border: 'none', 
            borderRadius: '50px', 
            cursor: 'pointer',
            fontSize: '18px',
            fontWeight: 'bold',
            transition: 'background-color 0.3s'
          }}
        >
          {isListening ? '🎙️ Listening... (Speak Now)' : '🎤 Tap to Speak'}
        </button>

        {/* Fallback Text Input */}
        <div style={{ display: 'flex', gap: '5px' }}>
          <input 
            type="text" 
            value={inputText} 
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendDataToAI(inputText)}
            placeholder="Or type here..."
            style={{ flexGrow: 1, padding: '10px', borderRadius: '5px', border: '1px solid #ccc' }}
          />
          <button 
            onClick={() => sendDataToAI(inputText)}
            style={{ padding: '10px', backgroundColor: '#6c757d', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}
          >
            Send
          </button>
        </div>
      </div>

      {/* Hidden audio player for ElevenLabs */}
      <audio ref={audioPlayerRef} style={{ display: 'none' }} controls />
    </div>
  );
};

export default VoiceIntakeWidget;