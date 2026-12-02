import { z } from "zod";

export const issueReportSchema = z.object({
  message: z.string().trim().min(3).max(4000),
  issueType: z.enum(["bug", "looks_wrong", "idea", "other"]),
  route: z.string().max(300), theme: z.string().max(20), appVersion: z.string().max(40),
  screenshotPath: z.string().max(300).nullable(),
  device: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])),
  consoleErrors: z.array(z.string().max(600)).max(20),
});

export type IssueReport = z.infer<typeof issueReportSchema>;
export function issueRow(report: IssueReport, userId: string) {
  if (report.screenshotPath && !report.screenshotPath.startsWith(`${userId}/`)) throw new Error("Invalid screenshot");
  return { user_id: userId, kind: "issue", issue_type: report.issueType, message: report.message,
    screen_name: report.route, route: report.route, app_version: report.appVersion, theme: report.theme,
    screenshot_path: report.screenshotPath, device: report.device, console_errors: report.consoleErrors };
}