import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = 'http://localhost:5000';
const socket = io(SOCKET_URL);

const ChatbotWidget = ({ restaurantId }) => {
  const [inputText, setInputText] = useState('');
  const [language, setLanguage] = useState('English');
  const [chatHistory, setChatHistory] = useState([]);
  const [isBotThinking, setIsBotThinking] = useState(false);
  const [isUserSpeaking, setIsUserSpeaking] = useState(false);
  const audioPlayerRef = useRef(null);

  useEffect(() => {
    socket.on('bot_text_response', (data) => {
      setChatHistory((prev) => [...prev, { sender: 'bot', text: data.text }]);
      setIsBotThinking(false);
    });

    socket.on('bot_audio_response', (data) => {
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

    socket.on('bot_error', (data) => {
      setChatHistory((prev) => [...prev, { sender: 'bot', text: `❌ ${data.message}` }]);
      setIsBotThinking(false);
    });

    return () => {
      socket.off('bot_text_response');
      socket.off('bot_audio_response');
      socket.off('bot_error');
    };
  }, []);

  const sendMessage = (textToSend = inputText) => {
    if (!textToSend.trim()) return;

    setChatHistory((prev) => [...prev, { sender: 'user', text: textToSend }]);
    setIsBotThinking(true);

    socket.emit('ask_chatbot', {
      restaurantId: restaurantId,
      userMessage: textToSend,
      preferredLanguage: language
    });

    setInputText('');
  };

  // --- NEW: SPEECH RECOGNITION LOGIC ---
  const startListening = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Sorry, your browser doesn't support voice input. Please use Google Chrome.");
      return;
    }

    const recognition = new SpeechRecognition();
    // Maps your dropdown language to the speech recognizer
    recognition.lang = language === 'Hindi' ? 'hi-IN' : language === 'Spanish' ? 'es-ES' : 'en-US'; 
    recognition.interimResults = false;

    recognition.onstart = () => setIsUserSpeaking(true);
    
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setInputText(transcript); // Put the spoken words into the input box
      sendMessage(transcript);  // Auto-send it!
    };

    recognition.onerror = (event) => console.error("Speech recognition error:", event.error);
    recognition.onend = () => setIsUserSpeaking(false);

    recognition.start();
  };

  return (
    <div style={{ border: '1px solid #ccc', padding: '20px', borderRadius: '10px', width: '400px', backgroundColor: 'white' }}>
      <h3 style={{ marginTop: 0 }}>Restaurant Assistant</h3>
      
      <select 
        value={language} 
        onChange={(e) => setLanguage(e.target.value)}
        style={{ width: '100%', marginBottom: '10px', padding: '8px', borderRadius: '5px' }}
      >
        <option value="English">English</option>
        <option value="Hindi">Hindi</option>
        <option value="Spanish">Spanish</option>
      </select>

      <div style={{ height: '300px', overflowY: 'auto', marginBottom: '10px', backgroundColor: '#f4f4f9', padding: '10px', borderRadius: '5px' }}>
        {chatHistory.map((msg, index) => (
          <div key={index} style={{ textAlign: msg.sender === 'user' ? 'right' : 'left', margin: '8px 0' }}>
            <span style={{ 
              backgroundColor: msg.sender === 'user' ? '#007BFF' : '#E0E0E0', 
              color: msg.sender === 'user' ? 'white' : 'black',
              padding: '10px', 
              borderRadius: '10px', 
              display: 'inline-block',
              maxWidth: '85%',
              wordWrap: 'break-word'
            }}>
              {msg.text}
            </span>
          </div>
        ))}
        {isBotThinking && <div style={{ color: 'gray', fontStyle: 'italic', fontSize: '0.9em' }}>Thinking...</div>}
      </div>

      <div style={{ display: 'flex', gap: '5px' }}>
        {/* NEW: MICROPHONE BUTTON */}
        <button 
          onClick={startListening}
          style={{ 
            padding: '10px', 
            backgroundColor: isUserSpeaking ? '#dc3545' : '#6c757d', 
            color: 'white', 
            border: 'none', 
            borderRadius: '5px', 
            cursor: 'pointer',
            minWidth: '40px'
          }}
          title="Hold to speak"
        >
          {isUserSpeaking ? '🎙️...' : '🎤'}
        </button>

        <input 
          type="text" 
          value={inputText} 
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
          placeholder="Type or speak..."
          style={{ flexGrow: 1, padding: '10px', borderRadius: '5px', border: '1px solid #ccc' }}
        />
        <button 
          onClick={() => sendMessage()}
          style={{ padding: '10px 15px', backgroundColor: '#28A745', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}
        >
          Send
        </button>
      </div>

      {/* Hidden audio player for ElevenLabs output */}
      <audio ref={audioPlayerRef} style={{ display: 'none' }} controls />
    </div>
  );
};

export default ChatbotWidget;