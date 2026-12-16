import { methods, ErrorCodes, type MethodName, type ResultOf } from '@harness/protocol';

export class RpcFailure extends Error {
  constructor(readonly code: number, message: string, readonly data?: unknown) {
    super(message);
  }
}

export const notFound = (what: string) => new RpcFailure(ErrorCodes.notFound, what);
export const conflict = (what: string) => new RpcFailure(ErrorCodes.conflict, what);
export const badParams = (what: string) => new RpcFailure(ErrorCodes.invalidParams, what);
export const denied = (what: string) => new RpcFailure(ErrorCodes.policyDenied, what);

type Handler<M extends MethodName> = (params: unknown) => Promise<ResultOf<M>> | ResultOf<M>;

/**
 * Method registry. Params are validated against the protocol schema before a
 * handler runs, so a malformed call can never reach daemon logic.
 */
export class Handlers {
  private readonly map = new Map<string, (params: unknown) => Promise<unknown>>();

  register<M extends MethodName>(name: M, fn: Handler<M>): void {
    const def = methods[name];
    this.map.set(name, async (raw: unknown) => {
      const parsed = def.params.safeParse(raw ?? {});
      if (!parsed.success) {
        const issue = parsed.error.issues[0];
        throw badParams(
          `${name}: ${issue?.path.join('.') || 'params'} ${issue?.message ?? 'is invalid'}`,
        );
      }
      return await fn(parsed.data as unknown);
    });
  }

  has(name: string): boolean { return this.map.has(name); }
  get registered(): string[] { return [...this.map.keys()].sort(); }

  async dispatch(method: string, params: unknown): Promise<unknown> {
    const fn = this.map.get(method);
    if (!fn) throw new RpcFailure(ErrorCodes.methodNotFound, `unknown method "${method}"`);
    return await fn(params);
  }
}
