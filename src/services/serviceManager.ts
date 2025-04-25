import authService from './authService';

// Define a type for services that can be updated with tokens
export interface TokenUpdatable {
  updateToken: (token: string | null) => Promise<void>;
}

// Keep track of registered services
const services = new Set<TokenUpdatable>();

// Register a service to receive token updates
export const registerService = (service: TokenUpdatable) => {
  if (!service || typeof service.updateToken !== 'function') {
    console.error('Invalid service registration:', service);
    throw new Error('Service must implement updateToken method');
  }
  services.add(service);
  if (__DEV__) {
    console.log('Service registered successfully');
  }
};

// Update all registered services with a new token
export const updateAllServicesTokens = async (
  token: string | null
): Promise<void> => {
  console.log(
    `Updating ${services.size} services with ${token ? 'new' : 'null'} token`
  );
  console.log('promise one', token);
  const serviceArray = Array.from(services);
  console.log('promise two');
  const results = await Promise.allSettled(
    serviceArray.map(async (service) => {
      console.log('promise three');
      const serviceName = service.constructor.name;
      try {
        console.log('promise four');
        console.log(`Updating token for service: ${serviceName}`);
        await authService.updateToken(token);
        await service.updateToken(token);
        console.log(`Successfully updated token for service: ${serviceName}`);
        return true;
      } catch (error) {
        console.log('promise five');
        console.error(
          `Failed to update token for service ${serviceName}:`,
          error
        );
        return false;
      }
    })
  );
  console.log('promise six');
  const failedServices = results.filter(
    (r) => r.status === 'rejected' || (r.status === 'fulfilled' && !r.value)
  );
  console.log('promise seven');
  if (failedServices.length > 0) {
    console.error(`Failed to update ${failedServices.length} services`);
    throw new Error('Some services failed to update their tokens');
  }
  console.log('promise eight');

  console.log('All services successfully updated with new token');
};
