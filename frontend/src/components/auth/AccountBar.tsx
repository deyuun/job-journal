import { signOutUser } from "../../api"

type Props = {
  email: string;
};

export default function AccountBar({ email }: Props) {
  async function handleSignOut() {
    await signOutUser();
  }

  return (
    <div className="account-bar">
      <span className="account-email" title={email}>{email}</span>
      <button className="link-button" onClick={handleSignOut}>
        sign out
      </button>
    </div>
  );
}