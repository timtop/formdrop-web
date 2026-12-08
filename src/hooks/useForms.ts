'use client';

import { useApiMutation, useApiQuery } from './useApi';

export interface Form {
  hashid: string;
  name: string;
  notifyEmail: string | null;
  redirectUrl: string | null;
  allowedDomain: string | null;
  honeypotEnabled: boolean;
  disabled: boolean;
  submissionCount: number;
  spamCount: number;
  lastSubmissionAt: string | null;
  createdAt: string;
}

export interface Submission {
  id: number;
  data: Record<string, string>;
  subject: string | null;
  replyTo: string | null;
  ip: string | null;
  userAgent: string | null;
  referer: string | null;
  spam: boolean;
  createdAt: string;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export type FormSettings = Partial<
  Pick<Form, 'name' | 'notifyEmail' | 'redirectUrl' | 'allowedDomain' | 'honeypotEnabled' | 'disabled'>
>;

export const formKeys = {
  all: ['forms'] as const,
  detail: (hashid: string) => ['forms', hashid] as const,
  submissions: (hashid: string) => ['forms', hashid, 'submissions'] as const,
  submissionPage: (hashid: string, page: number, spam: boolean) =>
    ['forms', hashid, 'submissions', { page, spam }] as const,
};

export const useForms = () =>
  useApiQuery<{ forms: Form[] }, Form[]>(formKeys.all, '/forms', { select: (d) => d.forms });

export const useForm = (hashid: string) =>
  useApiQuery<{ form: Form }, Form>(formKeys.detail(hashid), `/forms/${hashid}`, { select: (d) => d.form });

export const useSubmissions = (hashid: string, page: number, spam: boolean) =>
  useApiQuery<Page<Submission>>(formKeys.submissionPage(hashid, page, spam), `/forms/${hashid}/submissions`, {
    query: { page, spam: spam ? 1 : 0 },
    placeholderData: (prev) => prev,
  });

export const useCreateForm = () =>
  useApiMutation((api, input: { name: string; notifyEmail?: string }) => api.post<{ form: Form }>('/forms', input), {
    invalidate: [formKeys.all],
  });

export const useUpdateForm = (hashid: string) =>
  useApiMutation((api, input: FormSettings) => api.patch<{ form: Form }>(`/forms/${hashid}`, input), {
    invalidate: [formKeys.all, formKeys.detail(hashid)],
  });

export const useDeleteForm = () =>
  useApiMutation((api, hashid: string) => api.del(`/forms/${hashid}`), { invalidate: [formKeys.all] });

export const useMarkSpam = (hashid: string) =>
  useApiMutation(
    (api, { id, spam }: { id: number; spam: boolean }) => api.patch(`/forms/${hashid}/submissions/${id}`, { spam }),
    { invalidate: [formKeys.submissions(hashid), formKeys.detail(hashid), formKeys.all] },
  );

export const useDeleteSubmission = (hashid: string) =>
  useApiMutation((api, id: number) => api.del(`/forms/${hashid}/submissions/${id}`), {
    invalidate: [formKeys.submissions(hashid), formKeys.detail(hashid), formKeys.all],
  });
