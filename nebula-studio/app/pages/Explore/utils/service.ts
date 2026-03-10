import { post, get } from '@app/utils/http';

export const getVerticesFromGraph = (params: {
  displayStatus?: number;
  enableLogic?: number;
  graphName: string;
  limit?: number;
  searchStatus?: number;
  searchText?: string;
  text?: string;
}) => {
  return post('/filter/getVerticesFromGraph')(params);
};

export const getEdgeTypesComparison = (graphName: string) => {
  return get('/filter/compare')({ graphName });
};

export const getCorrespondingNodes = () => {
  return get('/filter/getCorrespondingNodes')();
};

export const findFullPath = (graphName: string, body: any) => {
  return post(`/network/findFullPath?graphName=${graphName}`)(body);
};

export const findNonCyclicalPath = (graphName: string, body: any) => {
  return post(`/network/findNonCyclicalPath?graphName=${graphName}`)(body);
};

export const getSocietyInfo = (graphName: string, body: any) => {
  return post(`/society/getInfo?graphName=${graphName}`)(body);
};
