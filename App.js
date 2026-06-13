import React, { useState } from "react";
import axios from "axios";
import { useDropzone } from "react-dropzone";
import "./App.css";

function App() {
  const [text, setText] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [extractedPreview, setExtractedPreview] = useState("");

  // ✅ Predict claim
  const handleSubmit = async (inputText) => {
    if (!inputText || inputText.trim() === "") {
      setError("No claim text available for prediction.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setResult(null);

      const response = await axios.post(
        "http://127.0.0.1:8000/predict",
        { text: inputText }
      );

      setResult(response.data);
    } catch (err) {
      console.error("Prediction Error:", err);
      setError("Prediction failed. Please check backend.");
    } finally {
      setLoading(false);
    }
  };

  // ✅ File upload + OCR
  const onDrop = async (acceptedFiles) => {
    if (!acceptedFiles.length) return;

    try {
      setLoading(true);
      setError("");
      setResult(null);

      const formData = new FormData();
      formData.append("file", acceptedFiles[0]);

      const response = await axios.post(
        "http://127.0.0.1:8000/upload",
        formData
      );

      const extracted = response.data.extracted_text;

      console.log("Extracted Text:", extracted);

      if (!extracted || extracted.trim() === "") {
        setError("OCR could not extract any text from the file.");
        setLoading(false);
        return;
      }

      setExtractedPreview(extracted.slice(0, 300));
      setText(extracted);

      await handleSubmit(extracted);

    } catch (err) {
      console.error("Upload Error:", err);
      setError("File upload failed. Check backend.");
      setLoading(false);
    }
  };

  const { getRootProps, getInputProps } = useDropzone({ onDrop });

  return (
    <div className="app-container">

      <div className="header">
        <h1 className="logo">♟️ Checkmate_x</h1>
        <p className="tagline">
          AI-Powered Insurance Claim Intelligence System
        </p>
      </div>

      <div className="glass-card">

        <h2>🚀 Insurance Claim Approval Predictor</h2>

        <textarea
          placeholder="Paste or enter claim details..."
          value={text}
          onChange={(e) => setText(e.target.value)}
        />

        <button onClick={() => handleSubmit(text)} disabled={loading}>
          {loading ? "Analyzing..." : "Predict Claim"}
        </button>

        <div {...getRootProps()} className="dropzone">
          <input {...getInputProps()} />
          📄 Drag & Drop PDF / DOC / Image
        </div>

        {/* ✅ OCR Preview */}
        {extractedPreview && (
          <div className="preview-box">
            <strong>Extracted Text Preview:</strong>
            <p>{extractedPreview}...</p>
          </div>
        )}

        {/* ✅ Error */}
        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        {/* ✅ Result */}
        {result && (
          <div className="result-section">
            <h3>
              {result.approved
                ? "✅ Likely Approved"
                : "❌ Likely Rejected"}
            </h3>

            <div className="progress-wrapper">
              <div
                className="progress-bar"
                style={{
                  width: `${result.approval_probability}%`
                }}
              />
            </div>

            <p className="percentage">
              {result.approval_probability}% Approval Probability
            </p>
          </div>
        )}

      </div>

      <footer>
        Developed by <span>Team Checkmate_x ♟️</span>
      </footer>

    </div>
  );
}

export default App;