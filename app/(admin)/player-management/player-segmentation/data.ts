export interface SegmentPlayer {
  id: string;
  username: string;
  status: "Active" | "Inactive" | "Frozen";
}

export interface PlayerSegment {
  id: string;
  name: string;
  minOdd: number;
  minSelection: number;
  createdBy: string;
  errorMessage: string;
  players: SegmentPlayer[];
}

