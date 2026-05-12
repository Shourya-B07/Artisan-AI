import { SpeechToTextResult, AudioProcessingStatus } from '../types/storytelling';
import { api } from './api';

export class SpeechService {
  static async convertSpeechToText(
    audioBlob: Blob,
    language: string,
    onProgress?: (status: AudioProcessingStatus) => void
  ): Promise<SpeechToTextResult> {
    const formData = new FormData();
    formData.append('audio', audioBlob, 'recording.webm');
    formData.append('language', language);

    try {
      onProgress?.({ status: 'processing', progress: 0, message: 'Uploading audio...' });

      const response = await api.post('/storytelling/speech-to-text', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 60000, // speech processing can be slow
      });

      onProgress?.({ status: 'processing', progress: 50, message: 'Processing audio...' });

      const result = response.data;

      onProgress?.({ status: 'completed', progress: 100, message: 'Audio processed successfully' });

      return result.data;
    } catch (error: any) {
      const msg = error.response?.data?.error?.message ?? error.message ?? 'Processing failed';
      onProgress?.({ status: 'error', progress: 0, message: msg });
      throw error;
    }
  }

  static async getSupportedLanguages(): Promise<string[]> {
    try {
      const response = await api.get('/storytelling/utils/supported-languages');
      const result = response.data;
      // API returns { success, data: [{ code, name }] }
      if (Array.isArray(result.data)) {
        return result.data.map((l: any) => l.code ?? l);
      }
      throw new Error('Unexpected supported languages response');
    } catch {
      throw new Error('Failed to fetch supported languages');
    }
  }

  static async testMicrophone(): Promise<boolean> {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
      return true;
    } catch {
      return false;
    }
  }

  static async getAudioDevices(): Promise<MediaDeviceInfo[]> {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      return devices.filter((d) => d.kind === 'audioinput');
    } catch {
      return [];
    }
  }
}