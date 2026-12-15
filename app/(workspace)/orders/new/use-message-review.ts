import { useCallback, useEffect, useState, type RefObject } from "react";
import type { Draft, Review } from "@/lib/orders/types";
import type { Prepared } from "@/lib/ai/types";
import { orderRequest, RequestError } from "../request";
import { readForm } from "./read-form";

type State = {
  review?: Review & { draft: Draft };
  error?: string;
  incomplete?: boolean;
};

export function useMessageReview(form: RefObject<HTMLFormElement | null>, prepared: Prepared | undefined, verified: boolean) {
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<State>({});

  function invalidate() {
    setState({});
    setRevision(n => n + 1);
  }

  const snapshot = useCallback(() => {
    if (!form.current || !prepared || !form.current.checkValidity()) return null;
    const draft = readForm(form.current, prepared.options);
    draft.messageHash = prepared.messageHash;
    if (verified && prepared.suggestion.advance) draft.verifiedAdvancePaise = prepared.suggestion.advance;
    return draft;
  }, [form, prepared, verified]);

  useEffect(() => {
    if (!prepared) return;
    let active = true;
    const timer = setTimeout(async () => {
      const draft = snapshot();
      if (!draft) {
        setState({ incomplete: true });
        return;
      }
      try {
        const result = await orderRequest<Review>("/preview", draft);
        if (active) setState({ review: { ...result, draft } });
      } catch (error) {
        if (active) setState({ error: error instanceof RequestError ? error.message : "Couldn’t check prices. Please try again." });
      }
    }, revision ? 300 : 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [prepared, revision, snapshot]);

  return { invalidate, snapshot, ...state };
}
