import { User } from './user.model';
import { Vendor } from './vendor.model';
import { DocumentStatus } from './status.enum';
import { Item } from './item.model';

export interface Bill {
  id: string;
  title: string;
  vendor: Vendor;
  item: Item;
  amount: number;

  date: string;
  imagePath: string | null;
  imageBase64?: string;
  description: string;
  status: DocumentStatus;
  createdBy?: User;
  reviewedBy?: User | null;
  reviewComments?: string;
  createdAt?: string;
  updatedAt?: string;
}
