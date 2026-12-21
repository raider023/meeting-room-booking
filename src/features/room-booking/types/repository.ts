export interface IBookingRepository {
  create(): Promise<void>;
  getAll(): Promise<void>;
  getByDate(date: string): Promise<void>;
  update(id: string): Promise<void>;
  delete(id: string): Promise<void>;
}
