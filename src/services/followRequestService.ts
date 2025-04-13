import { api } from './AxiosService';

/**
 * Service for interacting with follow requests
 */
class FollowRequestService {
  /**
   * Get pending follow requests for the current user
   */
  static async getPendingRequests() {
    try {
      const response = await api.get('/follow-requests/pending');
      return response.data;
    } catch (error) {
      console.error('Error fetching pending follow requests:', error);
      throw error;
    }
  }

  /**
   * Send a follow request to a user
   * @param userId - ID of the user to send the follow request to
   */
  static async sendRequest(userId: string) {
    try {
      const response = await api.post(`/follow-requests/${userId}`);
      return response.data;
    } catch (error) {
      console.error('Error sending follow request:', error);
      throw error;
    }
  }

  /**
   * Approve a follow request
   * @param requestId - ID of the follow request to approve
   */
  static async approveRequest(requestId: string) {
    try {
      const response = await api.post(`/follow-requests/${requestId}/approve`);
      return response.data;
    } catch (error) {
      console.error('Error approving follow request:', error);
      throw error;
    }
  }

  /**
   * Reject a follow request
   * @param requestId - ID of the follow request to reject
   */
  static async rejectRequest(requestId: string) {
    try {
      const response = await api.post(`/follow-requests/${requestId}/reject`);
      return response.data;
    } catch (error) {
      console.error('Error rejecting follow request:', error);
      throw error;
    }
  }
}

export default FollowRequestService;
