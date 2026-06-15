import { getCurrentSession } from "~/lib/server/auth/session";
import Navbar from "./navbar";

export default async function Header() {
  const { session } = await getCurrentSession();

  return (
    <header className="h-20 w-full">
      <div className="container h-full">
        <Navbar session={session!} />
      </div>
    </header>
  );
}
