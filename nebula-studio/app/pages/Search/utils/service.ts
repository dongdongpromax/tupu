import { post } from '@app/utils/http';

export const getVerticesFromGraph = (params: {
  displayStatus?: number;
  enableLogic?: number;
  graphName: string;
  limit?: number;
  searchStatus?: number;
  searchText?: string;
  text?: string;
  userId?: number;
}) => {
  return post('/filter/getVerticesFromGraph')(params);
};
