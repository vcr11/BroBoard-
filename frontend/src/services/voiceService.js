
class VoiceService {
  constructor() {
    this.recognition = null;
    this.synthesis = window.speechSynthesis;
    this.isListening = false;
  }

  initializeVoiceRecognition() {
    if ('webkitSpeechRecognition' in window) {
      this.recognition = new window.webkitSpeechRecognition();
      this.recognition.continuous = false;
      this.recognition.interimResults = false;
      this.recognition.lang = 'en-US';
    }
  }

  async startListening() {
    return new Promise((resolve, reject) => {
      if (!this.recognition) {
        reject(new Error('Speech recognition not supported'));
        return;
      }

      this.recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        resolve(transcript);
      };

      this.recognition.onerror = (event) => {
        reject(event.error);
      };

      this.recognition.start();
      this.isListening = true;
    });
  }

  speak(text) {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.8;
    utterance.pitch = 1;
    this.synthesis.speak(utterance);
  }

  parseVoiceCommand(transcript) {
    const commands = {
      'add task': { action: 'CREATE_TASK', data: transcript },
      'add expense': { action: 'CREATE_EXPENSE', data: transcript },
      'show tasks': { action: 'NAVIGATE', path: '/all-tasks' },
      'show expenses': { action: 'NAVIGATE', path: '/expenses' }
    };

    for (const [command, action] of Object.entries(commands)) {
      if (transcript.toLowerCase().includes(command)) {
        return action;
      }
    }

    return null;
  }
}

export default VoiceService;
