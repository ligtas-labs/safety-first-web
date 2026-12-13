import { useMutation } from "@tanstack/react-query";
import { notify } from "@/components/shared/notifications";
import { auth } from "@/lib/auth-client";

export function useUpdateAuthProfile() {
	return useMutation({
		mutationFn: async (displayName: string) => {
			if (!auth) throw new Error("Profile updates are unavailable.");
			const result = await auth.updateUser({ name: displayName });
			if (result.error) throw new Error("Could not save your profile.");
		},
		onSuccess: () => notify("Profile saved."),
		onError: (error) => notify(error.message, "error"),
	});
}
