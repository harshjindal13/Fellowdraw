"use client";

import { authClient } from "@/lib/auth/client";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";

type AuthUser = {
	name: string;
	email: string;
};

export function AuthPage({ isSignin }: { isSignin: boolean }) {
	const [user, setUser] = useState<AuthUser | null>(null);
	const [name, setName] = useState("");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [pending, setPending] = useState(false);
	const [checkingSession, setCheckingSession] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [message, setMessage] = useState<string | null>(null);

	useEffect(() => {
		let active = true;

		authClient
			.getSession()
			.then(({ data, error: sessionError }) => {
				if (!active) return;
				if (sessionError) {
					setError(sessionError.message ?? "Could not check the current session.");
					return;
				}
				if (data?.user) {
					setUser({ name: data.user.name, email: data.user.email });
				}
			})
			.catch((cause: unknown) => {
				if (active) setError(errorMessage(cause));
			})
			.finally(() => {
				if (active) setCheckingSession(false);
			});

		return () => {
			active = false;
		};
	}, []);

	async function refreshCurrentUser() {
		const { data, error: sessionError } = await authClient.getSession();
		if (sessionError) {
			throw new Error(
				sessionError.message ?? "Could not check the current session.",
			);
		}

		if (!data?.user) {
			setUser(null);
			return false;
		}

		setUser({ name: data.user.name, email: data.user.email });
		return true;
	}

	async function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setPending(true);
		setError(null);
		setMessage(null);

		try {
			const result = isSignin
				? await authClient.signIn.email({ email, password })
				: await authClient.signUp.email({ name, email, password });

			if (result.error) {
				setError(result.error.message ?? "Authentication failed.");
				return;
			}

			const hasSession = await refreshCurrentUser();
			if (hasSession) {
				setMessage(isSignin ? "You are signed in." : "Your account is ready.");
			} else {
				setMessage(
					"Your account was created, but no active session is available. Check the email verification setting for this Neon Auth branch.",
				);
			}
		} catch (cause: unknown) {
			setError(errorMessage(cause));
		} finally {
			setPending(false);
		}
	}

	async function handleSignOut() {
		setPending(true);
		setError(null);
		setMessage(null);

		try {
			const { error: signOutError } = await authClient.signOut();
			if (signOutError) {
				setError(signOutError.message ?? "Could not sign out.");
				return;
			}

			setUser(null);
			setMessage("You are signed out.");
		} catch (cause: unknown) {
			setError(errorMessage(cause));
		} finally {
			setPending(false);
		}
	}

	if (checkingSession) {
		return (
			<main className="flex min-h-screen items-center justify-center">
				<p role="status" className="text-sm text-muted-foreground">
					Checking your session…
				</p>
			</main>
		);
	}

	return (
		<main className="flex min-h-screen items-center justify-center bg-muted/40 px-4 py-12">
			<section className="w-full max-w-md rounded-xl border bg-background p-8 shadow-sm">
				<h1 className="text-2xl font-semibold tracking-tight">
					{user ? "You’re signed in" : isSignin ? "Sign in" : "Create your account"}
				</h1>
				<p className="mt-2 text-sm text-muted-foreground">
					{user
						? "Your Neon Auth session is active."
						: isSignin
							? "Sign in with your email and password."
							: "Sign up with your email and a password."}
				</p>

				{user ? (
					<div className="mt-6 space-y-4">
						<div className="rounded-md bg-muted p-4 text-sm">
							<p className="font-medium">{user.name}</p>
							<p className="text-muted-foreground">{user.email}</p>
						</div>
						<button
							type="button"
							onClick={handleSignOut}
							disabled={pending}
							className="w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60"
						>
							{pending ? "Signing out…" : "Sign out"}
						</button>
					</div>
				) : (
					<form onSubmit={handleSubmit} className="mt-6 space-y-4">
						{!isSignin && (
							<label className="block space-y-1.5 text-sm font-medium">
								Name
								<input
									autoComplete="name"
									required
									value={name}
									onChange={(event) => setName(event.target.value)}
									className="w-full rounded-md border bg-background px-3 py-2 font-normal"
								/>
							</label>
						)}
						<label className="block space-y-1.5 text-sm font-medium">
							Email
							<input
								type="email"
								autoComplete="email"
								required
								value={email}
								onChange={(event) => setEmail(event.target.value)}
								className="w-full rounded-md border bg-background px-3 py-2 font-normal"
							/>
						</label>
						<label className="block space-y-1.5 text-sm font-medium">
							Password
							<input
								type="password"
								autoComplete={isSignin ? "current-password" : "new-password"}
								minLength={8}
								required
								value={password}
								onChange={(event) => setPassword(event.target.value)}
								className="w-full rounded-md border bg-background px-3 py-2 font-normal"
							/>
						</label>

						{error && (
							<p role="alert" className="text-sm text-destructive">
								{error}
							</p>
						)}
						{message && (
							<p role="status" className="text-sm text-muted-foreground">
								{message}
							</p>
						)}

						<button
							type="submit"
							disabled={pending}
							className="w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60"
						>
							{pending
								? "Please wait…"
								: isSignin
									? "Sign in"
									: "Create account"}
						</button>
					</form>
				)}

				{error && user && (
					<p role="alert" className="mt-4 text-sm text-destructive">
						{error}
					</p>
				)}
				{message && user && (
					<p role="status" className="mt-4 text-sm text-muted-foreground">
						{message}
					</p>
				)}

				{!user && (
					<p className="mt-6 text-center text-sm text-muted-foreground">
						{isSignin ? "Need an account?" : "Already have an account?"}{" "}
						<Link
							href={isSignin ? "/signup" : "/signin"}
							className="font-medium text-primary underline-offset-4 hover:underline"
						>
							{isSignin ? "Sign up" : "Sign in"}
						</Link>
					</p>
				)}
				{user && (
					<p className="mt-6 text-center text-sm text-muted-foreground">
						<Link href="/" className="font-medium text-primary hover:underline">
							Return to Fellowdraw
						</Link>
					</p>
				)}
			</section>
		</main>
	);
}

function errorMessage(cause: unknown) {
	return cause instanceof Error
		? cause.message
		: "Authentication failed. Please try again.";
}
