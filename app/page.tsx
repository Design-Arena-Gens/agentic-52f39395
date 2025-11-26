'use client';

import { useState } from 'react';

interface LogEntry {
  timestamp: string;
  message: string;
  type: 'info' | 'success' | 'error';
}

export default function Home() {
  const [apiUrl, setApiUrl] = useState('');
  const [authToken, setAuthToken] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [likeCount, setLikeCount] = useState(0);
  const [intervalTime, setIntervalTime] = useState(5);
  const [maxLikes, setMaxLikes] = useState(50);

  const addLog = (message: string, type: 'info' | 'success' | 'error' = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, { timestamp, message, type }]);
  };

  const startAgent = async () => {
    if (!apiUrl || !authToken) {
      addLog('Please provide API URL and Auth Token', 'error');
      return;
    }

    setIsRunning(true);
    setLikeCount(0);
    setLogs([]);
    addLog('Agent started', 'success');

    try {
      const response = await fetch('/api/like-agent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'start',
          apiUrl,
          authToken,
          intervalTime,
          maxLikes,
        }),
      });

      const data = await response.json();

      if (data.success) {
        addLog(`Agent initialized - will like up to ${maxLikes} posts`, 'success');
        pollStatus();
      } else {
        addLog(`Failed to start: ${data.error}`, 'error');
        setIsRunning(false);
      }
    } catch (error) {
      addLog(`Error starting agent: ${error}`, 'error');
      setIsRunning(false);
    }
  };

  const stopAgent = async () => {
    try {
      await fetch('/api/like-agent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'stop',
        }),
      });

      setIsRunning(false);
      addLog('Agent stopped', 'info');
    } catch (error) {
      addLog(`Error stopping agent: ${error}`, 'error');
    }
  };

  const pollStatus = async () => {
    const interval = setInterval(async () => {
      try {
        const response = await fetch('/api/like-agent?action=status');
        const data = await response.json();

        if (data.running) {
          setLikeCount(data.likeCount);

          if (data.lastLog) {
            addLog(data.lastLog.message, data.lastLog.type);
          }

          if (!data.running || data.completed) {
            clearInterval(interval);
            setIsRunning(false);
            if (data.completed) {
              addLog(`Completed: Liked ${data.likeCount} posts`, 'success');
            }
          }
        } else {
          clearInterval(interval);
          setIsRunning(false);
        }
      } catch (error) {
        clearInterval(interval);
        setIsRunning(false);
      }
    }, 2000);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-600 via-pink-500 to-red-500 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-purple-600 to-pink-600 p-6">
            <h1 className="text-3xl font-bold text-white">Under 25 Like Agent</h1>
            <p className="text-purple-100 mt-2">Automated post liking bot</p>
          </div>

          <div className="p-6 space-y-6">
            {/* Configuration */}
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Under 25 API URL
                </label>
                <input
                  type="text"
                  value={apiUrl}
                  onChange={(e) => setApiUrl(e.target.value)}
                  placeholder="https://api.under25app.com"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  disabled={isRunning}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Authentication Token
                </label>
                <input
                  type="password"
                  value={authToken}
                  onChange={(e) => setAuthToken(e.target.value)}
                  placeholder="Your auth token"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  disabled={isRunning}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Interval (seconds)
                  </label>
                  <input
                    type="number"
                    value={intervalTime}
                    onChange={(e) => setIntervalTime(Number(e.target.value))}
                    min="1"
                    max="60"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    disabled={isRunning}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Max Likes
                  </label>
                  <input
                    type="number"
                    value={maxLikes}
                    onChange={(e) => setMaxLikes(Number(e.target.value))}
                    min="1"
                    max="1000"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    disabled={isRunning}
                  />
                </div>
              </div>
            </div>

            {/* Controls */}
            <div className="flex gap-4">
              <button
                onClick={startAgent}
                disabled={isRunning}
                className={`flex-1 py-3 px-6 rounded-lg font-semibold text-white transition-all ${
                  isRunning
                    ? 'bg-gray-400 cursor-not-allowed'
                    : 'bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 transform hover:scale-105'
                }`}
              >
                {isRunning ? 'Running...' : 'Start Agent'}
              </button>

              <button
                onClick={stopAgent}
                disabled={!isRunning}
                className={`flex-1 py-3 px-6 rounded-lg font-semibold text-white transition-all ${
                  !isRunning
                    ? 'bg-gray-400 cursor-not-allowed'
                    : 'bg-red-600 hover:bg-red-700 transform hover:scale-105'
                }`}
              >
                Stop Agent
              </button>
            </div>

            {/* Status */}
            <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Status</p>
                  <p className="text-2xl font-bold text-purple-600">
                    {isRunning ? 'Running' : 'Stopped'}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Posts Liked</p>
                  <p className="text-2xl font-bold text-pink-600">{likeCount}</p>
                </div>
              </div>
            </div>

            {/* Logs */}
            <div>
              <h2 className="text-lg font-semibold text-gray-800 mb-3">Activity Log</h2>
              <div className="bg-gray-900 rounded-lg p-4 h-64 overflow-y-auto font-mono text-sm">
                {logs.length === 0 ? (
                  <p className="text-gray-500">No logs yet...</p>
                ) : (
                  logs.map((log, index) => (
                    <div
                      key={index}
                      className={`mb-2 ${
                        log.type === 'error'
                          ? 'text-red-400'
                          : log.type === 'success'
                          ? 'text-green-400'
                          : 'text-gray-300'
                      }`}
                    >
                      <span className="text-gray-500">[{log.timestamp}]</span> {log.message}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Instructions */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h3 className="font-semibold text-blue-900 mb-2">Instructions</h3>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>1. Enter the Under 25 API URL (e.g., https://api.under25app.com)</li>
                <li>2. Provide your authentication token</li>
                <li>3. Set the interval between likes (in seconds)</li>
                <li>4. Set the maximum number of posts to like</li>
                <li>5. Click "Start Agent" to begin auto-liking posts</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
