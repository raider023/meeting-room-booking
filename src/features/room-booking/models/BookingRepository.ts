import type {IBookingRepository} from "../types/repository.ts";

export default class BookingRepository implements IBookingRepository {
  constructor(private apiClient: unknown) {}

  create(): Promise<void> {
    return undefined;
  }

  delete(id: string): Promise<void> {
    return undefined;
  }

  getAll(): Promise<void> {
    return undefined;
  }

  getByDate(date: string): Promise<void> {
    return undefined;
  }

  update(id: string): Promise<void> {
    return undefined;
  }

}
