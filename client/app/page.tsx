import { redirect } from "next/navigation";

// F1-4 puts the intro door here. Until then the first page is the quiz.
export default function Home() {
  redirect("/quiz");
}
