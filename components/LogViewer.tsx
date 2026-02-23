import React, { useEffect, useRef } from 'react';

interface LogViewerProps {
  logs: string[];
}

export const LogViewer: React.FC<LogViewerProps> = ({ logs }) => {
  const logContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs]);

  return (
    <div className="w-full">
      <p className="text-sm font-medium text-gray-700 mb-2">Process Log</p>
      <div 
        ref={logContainerRef} 
        className="w-full h-48 bg-gray-50 border border-gray-200 rounded-lg p-3 text-xs text-gray-700 font-mono overflow-y-auto"
      >
        {logs.map((log, index) => (
          <p key={index} className="whitespace-pre-wrap">{log}</p>
        ))}
      </div>
    </div>
  );
};