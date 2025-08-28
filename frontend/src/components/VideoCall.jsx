
import React, { useState, useRef, useEffect } from 'react';

const VideoCall = ({ groupCode, onClose }) => {
  const [isCallActive, setIsCallActive] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [participants, setParticipants] = useState([]);
  const localVideoRef = useRef(null);
  const localStream = useRef(null);

  useEffect(() => {
    // Initialize video call when component mounts
    initializeVideoCall();
    
    return () => {
      // Cleanup when component unmounts
      if (localStream.current) {
        localStream.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const initializeVideoCall = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      });
      
      localStream.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
      
      setIsCallActive(true);
      
      // In a real implementation, you would connect to a WebRTC signaling server
      // For now, this is a basic UI mockup
      setParticipants([
        { id: 'local', name: 'You', stream: stream }
      ]);
      
    } catch (error) {
      console.error('Error accessing media devices:', error);
      alert('Unable to access camera/microphone. Please check permissions.');
    }
  };

  const toggleMute = () => {
    if (localStream.current) {
      const audioTrack = localStream.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsMuted(!audioTrack.enabled);
      }
    }
  };

  const toggleVideo = () => {
    if (localStream.current) {
      const videoTrack = localStream.current.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsVideoOff(!videoTrack.enabled);
      }
    }
  };

  const endCall = () => {
    if (localStream.current) {
      localStream.current.getTracks().forEach(track => track.stop());
    }
    setIsCallActive(false);
    onClose();
  };

  const shareScreen = async () => {
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true
      });
      
      // Replace video track with screen share
      const videoTrack = screenStream.getVideoTracks()[0];
      const sender = localStream.current.getVideoTracks()[0];
      
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = screenStream;
      }
      
      videoTrack.onended = () => {
        // Switch back to camera when screen share ends
        if (localVideoRef.current && localStream.current) {
          localVideoRef.current.srcObject = localStream.current;
        }
      };
      
    } catch (error) {
      console.error('Error sharing screen:', error);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg w-full max-w-4xl h-3/4 flex flex-col">
        {/* Header */}
        <div className="bg-gray-800 text-white p-4 rounded-t-lg flex justify-between items-center">
          <h2 className="text-xl font-bold">🏠 House Meeting - Group {groupCode}</h2>
          <div className="flex items-center gap-2">
            <span className="text-green-400">● {participants.length} participant(s)</span>
            <button
              onClick={onClose}
              className="text-white hover:text-red-400 text-xl"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Video Grid */}
        <div className="flex-1 p-4 bg-gray-900">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 h-full">
            {/* Local Video */}
            <div className="relative bg-gray-800 rounded-lg overflow-hidden">
              <video
                ref={localVideoRef}
                autoPlay
                muted
                playsInline
                className="w-full h-full object-cover"
              />
              <div className="absolute bottom-2 left-2 bg-black bg-opacity-50 text-white px-2 py-1 rounded">
                You {isMuted && '🔇'} {isVideoOff && '📹'}
              </div>
            </div>

            {/* Placeholder for other participants */}
            <div className="bg-gray-700 rounded-lg flex items-center justify-center text-white">
              <div className="text-center">
                <div className="text-4xl mb-2">👤</div>
                <p>Waiting for participants...</p>
                <p className="text-sm text-gray-300 mt-2">
                  Share the meeting link with your roommates
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="bg-gray-800 p-4 rounded-b-lg flex justify-center gap-4">
          <button
            onClick={toggleMute}
            className={`p-3 rounded-full ${isMuted ? 'bg-red-500' : 'bg-gray-600'} text-white hover:opacity-80`}
          >
            {isMuted ? '🔇' : '🎤'}
          </button>
          
          <button
            onClick={toggleVideo}
            className={`p-3 rounded-full ${isVideoOff ? 'bg-red-500' : 'bg-gray-600'} text-white hover:opacity-80`}
          >
            {isVideoOff ? '📹' : '📷'}
          </button>
          
          <button
            onClick={shareScreen}
            className="p-3 rounded-full bg-blue-500 text-white hover:opacity-80"
          >
            🖥️
          </button>
          
          <button
            onClick={endCall}
            className="p-3 rounded-full bg-red-500 text-white hover:opacity-80"
          >
            📞
          </button>
        </div>

        {/* Meeting Info */}
        <div className="p-2 bg-gray-100 text-center text-sm text-gray-600">
          Meeting ID: {groupCode} | Click 🖥️ to share screen | Invite: /join-meeting/{groupCode}
        </div>
      </div>
    </div>
  );
};

export default VideoCall;
