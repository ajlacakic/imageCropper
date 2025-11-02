import { useState, useEffect } from "react";
import { useAuth0 } from "@auth0/auth0-react";
import "./App.css";
import AppHeader from "./components/AppHeader";
import ImageUploader from "./components/ImageUploader";
import Cropper from "./components/Cropper";
import PreviewPanel from "./components/PreviewPanel";
import Controls from "./components/Controls";
import * as imageAPI from "./api/image";

export default function App() {
  const {
    isLoading,
    isAuthenticated,
    loginWithRedirect,
    logout,
    user,
    getAccessTokenSilently
  } = useAuth0();

  
  const [file, setFile] = useState(null);
  const [localUrl, setLocalUrl] = useState(null);      
  const [cropPoints, setCropPoints] = useState(null);  

  
  const [serverPreviewUrl, setServerPreviewUrl] = useState(null); 
  const [downloadUrl, setDownloadUrl] = useState(null);           

  
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [loadingGenerate, setLoadingGenerate] = useState(false);
  const [error, setError] = useState("");

  const canAct = !!file && Array.isArray(cropPoints) && cropPoints.length >= 3;

  useEffect(() => {
    return () => {
      if (localUrl) URL.revokeObjectURL(localUrl);
      if (serverPreviewUrl) URL.revokeObjectURL(serverPreviewUrl);
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    };
  }, [localUrl, serverPreviewUrl, downloadUrl]);

  function resetAll() {
    if (localUrl) URL.revokeObjectURL(localUrl);
    if (serverPreviewUrl) URL.revokeObjectURL(serverPreviewUrl);
    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    setFile(null);
    setLocalUrl(null);
    setCropPoints(null);
    setServerPreviewUrl(null);
    setDownloadUrl(null);
    setError("");
  }

  function handleSelect(f, url) {
    resetAll();
    setFile(f);
    setLocalUrl(url);
  }

  async function handlePreview() {
    if (!canAct) return;
    setError("");
    setLoadingPreview(true);
    if (serverPreviewUrl) URL.revokeObjectURL(serverPreviewUrl);
    setServerPreviewUrl(null);

    try {
      const token = await getAccessTokenSilently();
      const { url } = await imageAPI.preview(file, cropPoints, token);
      setServerPreviewUrl(url);
    } catch (e) {
      setError(e?.message || "Preview failed");
    } finally {
      setLoadingPreview(false);
    }
  }

  async function handleGenerate() {
    if (!canAct) return;
    setError("");
    setLoadingGenerate(true);
    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    setDownloadUrl(null);

    try {
      const token = await getAccessTokenSilently();
      const { url } = await imageAPI.generate(file, cropPoints, token);
      setDownloadUrl(url);

      
      const a = document.createElement("a");
      a.href = url;
      a.download = "crop.png";
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (e) {
      setError(e?.message || "Generate failed");
    } finally {
      setLoadingGenerate(false);
    }
  }

  return (
    <div className="app">
      <AppHeader
        isAuthenticated={isAuthenticated}
        user={user}
        onLogin={() => loginWithRedirect()}
        onLogout={() => logout({ logoutParams: { returnTo: window.location.origin } })}
      />

      
      {isLoading && (
        <main className="container app--center">
          <div className="spinner" aria-label="Loading" />
          <div className="muted">Loading…</div>
        </main>
      )}

      
      {!isLoading && !isAuthenticated && (
        <main className="container">
          <section className="card center">
            <h2 className="title">Welcome</h2>
            <p className="muted">
              Sign in to upload a PNG, select points, preview, and generate your final crop.
            </p>
            <div className="spacer"></div>
            <button className="btn btn--primary" onClick={() => loginWithRedirect()}>
              Sign in to start
            </button>
          </section>
        </main>
      )}

      {!isLoading && isAuthenticated && (
        <main className="container">
          {!localUrl ? (
            <section className="card">
              <ImageUploader onSelect={handleSelect} />
            </section>
          ) : (
            <>
              <section className="card">
                <h3 className="section__title">Select crop area</h3>
                <Cropper src={localUrl} onChange={setCropPoints} />
              </section>

              <section className="card">
                <h3 className="section__title">Actions</h3>
                <Controls
                  canAct={canAct}
                  loadingPreview={loadingPreview}
                  loadingGenerate={loadingGenerate}
                  error={error}
                  onPreview={handlePreview}
                  onGenerate={handleGenerate}
                  onChangeImage={resetAll}
                />

                {serverPreviewUrl && (
  <div className="preview-wrapper">
    <div className="preview-container">
      <PreviewPanel src={serverPreviewUrl} />
    </div>

    {downloadUrl && (
      <div className="download-container">
        <a className="btn btn--accent" href={downloadUrl} download="crop.png">
          Download result
        </a>
      </div>
    )}
  </div>
)}

              </section>
            </>
          )}
        </main>
      )}
    </div>
  );
}
