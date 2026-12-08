import type { UseQueryResult } from "@tanstack/react-query";
import { ConfirmAction } from "@/components/shared/confirm-action";
import { LoadError, LoadingState } from "@/components/shared/loading";
import { Button, Input } from "@/components/ui";
import { ClassRoster } from "@/features/enrollment";
import type { SaveChange } from "@/lib/api-command";
import { clearFieldError } from "@/lib/forms/form-validation";
import { ClassCard } from "../components/class-card";
import { ClassDateFields } from "../forms/class-date-fields";
import { useClassDetailActions } from "../hooks/use-class-detail-actions";
import type { ClassRow } from "../types/classes-types";

export function ClassDetailPage({
	classes,
	archivedClasses,
	selectedClass,
	teacher,
	rosterClassId,
	setRosterClassId,
	busy,
	change,
	editClassError,
	setEditClassError,
}: {
	classes: UseQueryResult<ClassRow[]>;
	archivedClasses: UseQueryResult<ClassRow[]>;
	selectedClass?: ClassRow;
	teacher: boolean;
	rosterClassId?: string;
	setRosterClassId: (id: string | undefined) => void;
	busy: boolean;
	change: SaveChange;
	editClassError: string;
	setEditClassError: (message: string) => void;
}) {
	const { republish, saveDetails, decide, generate, replaceCode, archive } =
		useClassDetailActions(selectedClass, change, setEditClassError);
	return (
		<div className="class-detail">
			{classes.isSuccess && archivedClasses.isSuccess && !selectedClass && (
				<p>This class is unavailable.</p>
			)}
			{!selectedClass && (classes.isPending || archivedClasses.isPending) && (
				<LoadingState layout="detail" message="Loading class…" />
			)}
			{!selectedClass && archivedClasses.isError && (
				<LoadError
					message="Class details could not be loaded."
					onRetry={() => {
						void archivedClasses.refetch();
					}}
				/>
			)}
			{selectedClass && (
				<>
					{teacher && (
						<fieldset className="class-view-tabs">
							<legend className="sr-only">Class views</legend>
							<Button
								aria-pressed={rosterClassId !== selectedClass.id}
								variant={
									rosterClassId !== selectedClass.id ? "default" : "outline"
								}
								onClick={() => setRosterClassId(undefined)}
							>
								Class details
							</Button>
							<Button
								aria-pressed={rosterClassId === selectedClass.id}
								variant={
									rosterClassId === selectedClass.id ? "default" : "outline"
								}
								onClick={() => setRosterClassId(selectedClass.id)}
							>
								Students
							</Button>
						</fieldset>
					)}
					{teacher && rosterClassId === selectedClass.id ? (
						<ClassRoster
							key={selectedClass.id}
							classroom={selectedClass}
							busy={busy}
							decide={decide}
						/>
					) : (
						<div
							className="class-detail-workspace"
							data-has-settings={
								(teacher &&
									(!selectedClass.archived ||
										Boolean(selectedClass.courseId))) ||
								undefined
							}
						>
							<section
								className="class-detail-panel class-detail-main"
								aria-labelledby="class-workspace-heading"
							>
								<h2 id="class-workspace-heading">
									{selectedClass.archived
										? "Class details"
										: teacher
											? "Class access"
											: "Enrollment"}
								</h2>
								<ClassCard
									detail
									classroom={selectedClass}
									code={
										teacher ? (selectedClass.joinCode ?? undefined) : undefined
									}
									teacher={teacher}
									busy={busy}
									generate={generate}
									replaceCode={replaceCode}
								/>
							</section>
							{teacher && selectedClass?.archived && selectedClass.courseId && (
								<aside
									className="class-detail-panel class-detail-settings"
									aria-labelledby="class-republish-heading"
								>
									<h2 id="class-republish-heading">Republish class</h2>
									<p>
										Republishing makes the class active again. Extend the end
										date if the class has ended.
									</p>
									<form
										noValidate
										onInput={clearFieldError}
										onSubmit={republish}
									>
										<label htmlFor="republish-end-date">
											End date
											<Input
												id="republish-end-date"
												name="endsOn"
												type="date"
												defaultValue={selectedClass.endsOn}
											/>
										</label>
										{editClassError && (
											<p className="class-form-error" role="alert">
												{editClassError}
											</p>
										)}
										<Button type="submit" disabled={busy}>
											Republish class
										</Button>
									</form>
								</aside>
							)}
							{teacher && selectedClass && !selectedClass.archived && (
								<aside
									className="class-detail-panel class-detail-settings"
									aria-labelledby="class-settings-heading"
									key={selectedClass.id}
								>
									<h2 id="class-settings-heading">Class settings</h2>
									<form
										noValidate
										onInput={(event) => {
											clearFieldError(event);

											setEditClassError("");
										}}
										onSubmit={saveDetails}
									>
										<div>
											<label htmlFor="edit-class-name">Class name</label>
											<Input
												id="edit-class-name"
												name="name"
												required
												maxLength={160}
												defaultValue={selectedClass.name}
												readOnly={Boolean(selectedClass.courseId)}
											/>
										</div>
										<div>
											<label htmlFor="edit-stub-code">
												Section / stub code{" "}
											</label>
											<Input
												id="edit-stub-code"
												name="stubCode"
												maxLength={40}
												defaultValue={selectedClass.stubCode}
											/>
										</div>
										<ClassDateFields
											prefix="edit-class"
											classroom={selectedClass}
										/>
										{editClassError && (
											<p className="class-form-error" role="alert">
												{editClassError}
											</p>
										)}
										<Button disabled={busy} type="submit">
											Save class details
										</Button>
									</form>
									<ConfirmAction
										label="Archive class"
										description="Archiving removes this class from active views and preserves its records."
										disabled={busy}
										onConfirm={archive}
									/>
								</aside>
							)}
						</div>
					)}
				</>
			)}
		</div>
	);
}
