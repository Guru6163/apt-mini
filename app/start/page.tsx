import { redirect } from "next/navigation";

/** Legacy entry — authenticated workplace is the supported start path. */
export default function StartPage() {
  redirect("/workplace");
}
