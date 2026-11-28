import { useEffect, useRef, useState } from "react";
import { getStories, submitStory } from "../api/apiClient.js";
import { useToast } from "../context/ToastContext.jsx";
import LoadingSpinner from "../components/common/LoadingSpinner.jsx";

const GALLERY_IMAGES = [
  { src: "/images/lakemountains.jpg", alt: "Lake and mountains" },
  { src: "/images/paragliding.jpg", alt: "Paragliding" },
  { src: "/images/citystreet.webp", alt: "City street at night" },
  { src: "/images/beach.jpg", alt: "Person on a beach" },
  { src: "/images/cliff.jpg", alt: "Person on a cliff" },
  { src: "/images/forest.jpg", alt: "Person exploring a forest" },
  { src: "/images/hotairballoon.jpg", alt: "Hot air balloon over city" },
  { src: "/images/culture.jpg", alt: "Cultural scene in Japan" },
];

function StorySlideshow({ stories }) {
  const [current, setCurrent] = useState(0);
  const timerRef = useRef(null);

  const startAuto = () => {
    timerRef.current = setInterval(() => {
      setCurrent((c) => (c + 1) % stories.length);
    }, 4000);
  };

  useEffect(() => {
    if (stories.length < 2) return;
    startAuto();
    return () => clearInterval(timerRef.current);
  }, [stories.length]); // eslint-disable-line

  const goTo = (i) => {
    clearInterval(timerRef.current);
    setCurrent(i);
    startAuto();
  };
  const prev = () => goTo((current - 1 + stories.length) % stories.length);
  const next = () => goTo((current + 1) % stories.length);

  if (!stories.length) return <p style={{ color: "var(--text-muted)" }}>No stories yet. Be the first to share!</p>;

  const s = stories[current];
  return (
    <div className="slideshow-container">
      <h2>Traveler Stories</h2>
      <div
        className="slideshow"
        onMouseEnter={() => clearInterval(timerRef.current)}
        onMouseLeave={startAuto}
      >
        <div className="story-slide active">
          {s.image && (
            <img
              src={s.image.startsWith("/") ? s.image : `/images/${s.image}`}
              alt={s.authorName}
              onError={(e) => { e.target.style.display = "none"; }}
            />
          )}
          <div className="slide-content">
            <h3>{s.authorName}{s.location ? ` from ${s.location}` : ""}</h3>
            <p>"{s.content}"</p>
          </div>
        </div>
      </div>
      {stories.length > 1 && (
        <div className="slideshow-controls">
          <button className="arrow prev" onClick={prev} aria-label="Previous story">&#10094;</button>
          <div className="dot-indicators">
            {stories.map((_, i) => (
              <button
                key={i}
                className={`dot${i === current ? " dot--active" : ""}`}
                onClick={() => goTo(i)}
                aria-label={`Story ${i + 1}`}
              />
            ))}
          </div>
          <button className="arrow next" onClick={next} aria-label="Next story">&#10095;</button>
        </div>
      )}
    </div>
  );
}

function LightboxGallery() {
  const [lightbox, setLightbox] = useState(null);

  return (
    <>
      <section className="photo-gallery-section">
        <h2>Traveler Photo Gallery</h2>
        <p>A visual journey through the incredible places our community has explored.</p>
        <div className="photo-grid">
          {GALLERY_IMAGES.map(({ src, alt }) => (
            <img
              key={src}
              src={src}
              alt={alt}
              onClick={() => setLightbox({ src, alt })}
              style={{ cursor: "zoom-in" }}
              onError={(e) => { e.target.style.display = "none"; }}
            />
          ))}
        </div>
      </section>

      {lightbox && (
        <div
          className="modal-overlay"
          onClick={() => setLightbox(null)}
          style={{ zIndex: 2000 }}
        >
          <div onClick={(e) => e.stopPropagation()} style={{ maxWidth: "90vw", maxHeight: "90vh", position: "relative" }}>
            <button
              onClick={() => setLightbox(null)}
              style={{ position: "absolute", top: "-14px", right: "-14px", background: "#fff", border: "none", borderRadius: "50%", width: 32, height: 32, fontSize: "1.2rem", cursor: "pointer", zIndex: 1 }}
              aria-label="Close lightbox"
            >×</button>
            <img
              src={lightbox.src}
              alt={lightbox.alt}
              style={{ maxWidth: "90vw", maxHeight: "80vh", borderRadius: "var(--radius-md)", display: "block" }}
            />
            <p style={{ color: "#fff", textAlign: "center", marginTop: 8, fontSize: "0.9rem" }}>{lightbox.alt}</p>
          </div>
        </div>
      )}
    </>
  );
}

export default function CommunityPage() {
  const [stories, setStories] = useState([]);
  const [loading, setLoading] = useState(true);
  const { success, error } = useToast();
  const [form, setForm] = useState({ authorName: "", location: "", content: "" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getStories()
      .then(({ data }) => setStories(data.filter((s) => s.status === "approved")))
      .finally(() => setLoading(false));
  }, []);

  const handle = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const { data } = await submitStory(form);
      setStories((prev) => [data, ...prev]);
      setForm({ authorName: "", location: "", content: "" });
      success("Story submitted! It will appear after approval. 🌍");
    } catch (err) {
      error(err.message || "Failed to submit story.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <section className="community-main">
        <h1>Join Our Travel Community</h1>
        <p>Share your adventures and get inspired by others&apos; journeys.</p>

        <div className="story-container">
          {loading ? <LoadingSpinner /> : <StorySlideshow stories={stories} />}

          <div className="share-story-form">
            <h2>Share Your Story!</h2>
            <p>Inspire others with your own travel adventures.</p>
            <form className="story-form" onSubmit={submit}>
              <div className="form-group">
                <label htmlFor="authorName">Your Name:</label>
                <input id="authorName" name="authorName" type="text" required value={form.authorName} onChange={handle} />
              </div>
              <div className="form-group">
                <label htmlFor="location">Where did you travel?</label>
                <input id="location" name="location" type="text" required value={form.location} onChange={handle} />
              </div>
              <div className="form-group">
                <label htmlFor="content">Your Story:</label>
                <textarea id="content" name="content" rows={5} required value={form.content} onChange={handle} />
              </div>
              <button type="submit" className="btn submit-btn" disabled={busy}>
                {busy ? "Submitting…" : "Submit Story"}
              </button>
            </form>
          </div>
        </div>
      </section>

      <LightboxGallery />
    </>
  );
}
