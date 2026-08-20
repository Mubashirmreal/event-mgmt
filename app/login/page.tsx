import { redirect } from "next/navigation";
import { isAuthDisabled } from "@/lib/auth-config";
import { LoginForm } from "./LoginForm";

export default function LoginPage() {
    if (isAuthDisabled()) {
        redirect("/dashboard");
    }

    return <LoginForm />;
}
