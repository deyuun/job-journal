type GuestBannerProps = {
  onSignIn: () => void;
  showSignIn: boolean;
};

export function GuestBanner({ onSignIn, showSignIn }: GuestBannerProps) {
  return (
    <div className="guest-banner">
      <p>
        <span className="guest-label">Guest</span>
        Entries stay in this browser, up to 5. Sign in to keep them anywhere.
      </p>
      {showSignIn && (
        <button type="button" className="guest-link" onClick={onSignIn}>
          Sign in
        </button>
      )}
    </div>
  );
}