import z from "zod";

export const saveResponseContract = z.object({
    responseId: z.string(),
    message: z.string()
});