import React from 'react';
import VoiceIntakeWidget from './components/VoiceIntakeWidget';
// import ChatbotWidget from './components/ChatbotWidget'; // Keep this if you want to see both

function App() {
  // Dummy donor ID for testing
  const testDonorId = "60d5ecb8b392d700153ef299"; 

  return (
    <div style={{ 
      display: 'flex', flexDirection: 'column', alignItems: 'center', 
      minHeight: '100vh', fontFamily: 'sans-serif', backgroundColor: '#f4f4f9', padding: '40px'
    }}>
      <h1>Food Rescue: Test Lab 🧪</h1>
      
      <div style={{ display: 'flex', gap: '40px', marginTop: '20px', flexWrap: 'wrap', justifyContent: 'center' }}>
        
        {/* NEW AI INTAKE WIDGET */}
        <div>
          <h2 style={{ textAlign: 'center', color: '#555' }}>Donor View (Intake)</h2>
          <VoiceIntakeWidget donorId={testDonorId} />
        </div>

        {/* YOUR PREVIOUS CHATBOT WIDGET (Optional) */}
        {/* <div>
          <h2 style={{ textAlign: 'center', color: '#555' }}>NGO View (Chatbot)</h2>
          <ChatbotWidget restaurantId="YOUR_RESTRO_ID_HERE" />
        </div> 
        */}

      </div>
    </div>
  );
}

export default App;