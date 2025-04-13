import { MaterialTopTabScreenProps } from '@react-navigation/material-top-tabs';

export type AdminTabParamList = {
  Overview: {
    analytics: {
      totalUsers: number;
      totalPosts: number;
      newUsersToday: number;
      usersByLocation: Array<{
        _id: string;
        count: number;
      }>;
      userGrowthData?: Array<{
        date: string;
        count: number;
      }>;
    };
  };
  Users: undefined;
  Posts: undefined;
  Reports: undefined;
  Security: undefined;
};

export type AdminTabScreenProps<T extends keyof AdminTabParamList> = 
  MaterialTopTabScreenProps<AdminTabParamList, T>;
