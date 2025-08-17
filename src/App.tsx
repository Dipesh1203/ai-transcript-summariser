import React, { useState } from 'react';
import { Upload, FileText, Wand2, Edit3, Mail, Copy, Check } from 'lucide-react';

interface ApiResponse {
  success: boolean;
  content?: string;
  summary?: string;
  message?: string;
  error?: string;
}

function App() {
  const [transcript, setTranscript] = useState<string>('');
  const [prompt, setPrompt] = useState<string>('');
  const [summary, setSummary] = useState<string>('');
  const [recipients, setRecipients] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isSending, setIsSending] = useState<boolean>(false);
  const [message, setMessage] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('transcript', file);

    try {
      const response = await fetch('http://localhost:3000/api/upload-transcript', {
        method: 'POST',
        body: formData,
      });

      const data: ApiResponse = await response.json();
      if (data.success && data.content) {
        setTranscript(data.content);
        setMessage('File uploaded successfully!');
        setTimeout(() => setMessage(''), 3000);
      } else {
        setMessage('Error uploading file: ' + data.error);
      }
    } catch (error) {
      setMessage('Error uploading file. Make sure the server is running.');
    }
  };

  const generateSummary = async () => {
    if (!transcript.trim() || !prompt.trim()) {
      setMessage('Please provide both transcript and prompt.');
      return;
    }

    setIsGenerating(true);
    try {
      const response = await fetch('http://localhost:3000/api/generate-summary', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          transcript,
          prompt,
        }),
      });

      const data: ApiResponse = await response.json();
      if (data.success && data.summary) {
        setSummary(data.summary);
        setMessage('Summary generated successfully!');
        setTimeout(() => setMessage(''), 3000);
      } else {
        setMessage('Error generating summary: ' + data.error);
      }
    } catch (error) {
      setMessage('Error connecting to server. Make sure it\'s running.');
    } finally {
      setIsGenerating(false);
    }
  };

  const sendEmail = async () => {
    if (!summary.trim() || !recipients.trim()) {
      setMessage('Please provide both summary and recipients.');
      return;
    }

    const emailList = recipients.split(',').map(email => email.trim()).filter(email => email);
    if (emailList.length === 0) {
      setMessage('Please provide valid email addresses.');
      return;
    }

    setIsSending(true);
    try {
      const response = await fetch('http://localhost:3000/api/send-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          recipients: emailList,
          subject: 'Meeting Summary',
          summary,
        }),
      });

      const data: ApiResponse = await response.json();
      if (data.success) {
        setMessage('Email sent successfully!');
        setTimeout(() => setMessage(''), 3000);
      } else {
        setMessage('Error sending email: ' + data.error);
      }
    } catch (error) {
      setMessage('Error connecting to server. Make sure it\'s running.');
    } finally {
      setIsSending(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            AI Meeting Notes Summarizer
          </h1>
          <p className="text-gray-600">
            Upload transcripts, customize prompts, and share AI-generated summaries
          </p>
        </div>

        {message && (
          <div className={`mb-6 p-4 rounded-lg ${message.includes('Error')
            ? 'bg-red-50 border border-red-200 text-red-700'
            : 'bg-green-50 border border-green-200 text-green-700'
            }`}>
            {message}
          </div>
        )}

        <div className="bg-white rounded-lg shadow-sm border p-6 mb-6">
          <div className="flex items-center mb-4">
            <FileText className="w-5 h-5 text-blue-600 mr-2" />
            <h2 className="text-xl font-semibold">1. Upload or Enter Transcript</h2>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Upload Text File
              </label>
              <div className="flex items-center space-x-4">
                <label className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer">
                  <Upload className="w-4 h-4 mr-2" />
                  Choose File
                  <input
                    type="file"
                    accept=".txt,.md"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="text-center text-gray-500">or</div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Paste Transcript Directly
              </label>
              <textarea
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder="Paste your meeting transcript here..."
                rows={8}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-6 mb-6">
          <div className="flex items-center mb-4">
            <Edit3 className="w-5 h-5 text-blue-600 mr-2" />
            <h2 className="text-xl font-semibold">2. Custom Instructions</h2>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Enter your summarization prompt
            </label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g., 'Summarize in bullet points for executives' or 'Highlight only action items and deadlines'"
              rows={3}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <button
            onClick={generateSummary}
            disabled={isGenerating || !transcript.trim() || !prompt.trim()}
            className="mt-4 flex items-center px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            <Wand2 className="w-4 h-4 mr-2" />
            {isGenerating ? 'Generating...' : 'Generate Summary'}
          </button>
        </div>

        {summary && (
          <div className="bg-white rounded-lg shadow-sm border p-6 mb-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center">
                <Wand2 className="w-5 h-5 text-blue-600 mr-2" />
                <h2 className="text-xl font-semibold">3. Generated Summary</h2>
              </div>
              <button
                onClick={copyToClipboard}
                className="flex items-center px-3 py-1 text-sm text-blue-600 hover:bg-blue-50 rounded"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 mr-1" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 mr-1" />
                    Copy
                  </>
                )}
              </button>
            </div>

            <textarea
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              rows={12}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        )}

        {summary && (
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <div className="flex items-center mb-4">
              <Mail className="w-5 h-5 text-blue-600 mr-2" />
              <h2 className="text-xl font-semibold">4. Share via Email</h2>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Recipient Email Addresses (comma-separated)
                </label>
                <input
                  type="text"
                  value={recipients}
                  onChange={(e) => setRecipients(e.target.value)}
                  placeholder="john@example.com, jane@example.com"
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <button
                onClick={sendEmail}
                disabled={isSending || !summary.trim() || !recipients.trim()}
                className="flex items-center px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
              >
                <Mail className="w-4 h-4 mr-2" />
                {isSending ? 'Sending...' : 'Send Email'}
              </button>
            </div>
          </div>
        )}

        <div className="mt-8 bg-yellow-50 border border-yellow-200 rounded-lg p-6">
          <h3 className="font-semibold text-yellow-800 mb-2">Setup Required</h3>
          <p className="text-yellow-700 text-sm mb-2">
            To use this application, you need to:
          </p>
          <ol className="text-yellow-700 text-sm list-decimal list-inside space-y-1">
            <li>Create a <code>.env</code> file with your OpenAI API key and Gmail credentials</li>
            <li>Run the server with <code>npm run server</code></li>
            <li>Make sure both frontend and backend are running</li>
          </ol>
        </div>
      </div>
    </div>
  );
}

export default App;