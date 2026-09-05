import { type JSX, type ReactNode } from "react";

type CardProps = {
	className?: string;
	children: ReactNode;
	title?: string;
	href?: string;
};

export function Card({
	className,
	title,
	children,
	href,
}: CardProps): JSX.Element {
	if (href && title) {
		return (
			<a
				className={className}
				href={`${href}?utm_source=create-turbo&utm_medium=basic&utm_campaign=create-turbo`}
				rel="noopener noreferrer"
				target="_blank"
			>
				<h2>
					{title} <span>-&gt;</span>
				</h2>
				<p>{children}</p>
			</a>
		);
	}

	return <div className={className}>{children}</div>;
}
