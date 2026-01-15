import React from 'react';
import FraudDashboard from './components/FraudDashboard';
import { Toaster } from 'react-hot-toast';

function App() {
    return (
        <div className="App">
            <Toaster />
            <FraudDashboard />
        </div>
    );
}

export default App;
