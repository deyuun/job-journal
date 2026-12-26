type GuestBannerProps = {
  onSignIn: () => void;
};

export function GuestBanner({ onSignIn }: GuestBannerProps) {
  return (
    <div className="guest-banner">
      <span className="guest-stamp">GUEST</span>
      <p>
        Entries stay in this browser, up to 5. Sign in to keep them anywhere.
      </p>
      <button type="button" className="guest-link" onClick={onSignIn}>
        Sign in
      </button>
    </div>
  );
}