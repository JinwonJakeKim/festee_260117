// 백엔드 SDK 의 엔티티에는 count 가 없어, filter 결과 길이로 집계하는 count 를 덧붙인 entities 프록시를 만든다.
// (최대 5000건까지 집계)
export function withCount(entities: any) {
  return new Proxy(entities, {
    get(target, name) {
      const ent = target[name];
      if (!ent || typeof ent !== 'object') return ent;
      return new Proxy(ent, {
        get(t2, method) {
          if (method === 'count') {
            return async (query: Record<string, unknown> = {}) => (await t2.filter(query, '-created_date', 5000)).length;
          }
          const v = t2[method];
          return typeof v === 'function' ? v.bind(t2) : v;
        },
      });
    },
  });
}