// Sends the sign in code to a person's inbox
// Until there's a domain to send from, the code is printed in the terminal
export async function sendLoginCode(email: string, code: string): Promise<void>{
  // Real sending gets added when there's a domain (phase 5).
  // A code is never printed in production, because logs can be read by others
  if (process.env.NODE_ENV === "production") {
    throw new Error("Email sending isn't set up yet") 
  }

  console.log(`\n[login code] ${email}: ${code}\n`);
}