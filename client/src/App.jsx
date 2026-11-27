import { useEffect, useState } from 'react';
import api from './api';

function App() {
  const [status, setStatus] = useState('Checking...');

  useEffect(() => {
    api.get('/health')
      .then((res) => setStatus(`API: ${res.data.status}`))
      .catch(() => setStatus('API not reachable'));
  }, []);

  return (
    <div>
      <h1>Sweety</h1>
      <p>{status}</p>
    </div>
  );
}

export default App;