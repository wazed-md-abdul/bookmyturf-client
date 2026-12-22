export const queryKeys = {
  auth: {
    me: ["auth", "me"] as const,
    config: ["auth", "config"] as const,
  },
  turfs: {
    all: ["turfs"] as const,
    list: (filters: {
      search: string;
      area: string;
      size: string;
      sort: string;
      page: number;
    }) => ["turfs", "list", filters] as const,
    detail: (id: string) => ["turfs", "detail", id] as const,
    slots: (id: string, date: string) => ["turfs", "slots", id, date] as const,
  },
  bookings: {
    mine: ["bookings", "mine"] as const,
  },
  owner: {
    all: ["owner"] as const,
    stats: ["owner", "stats"] as const,
    turfs: ["owner", "turfs"] as const,
    bookings: (status: string) => ["owner", "bookings", status] as const,
  },
  admin: {
    all: ["admin"] as const,
    stats: ["admin", "stats"] as const,
    users: (filters: { role: string; search: string }) =>
      ["admin", "users", filters] as const,
    payments: ["admin", "payments"] as const,
  },
};
