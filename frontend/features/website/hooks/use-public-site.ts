// Website feature hooks — UI logic only. Components get their data from
// these hooks; they never fetch or call useQuery themselves.
import { useMutation, useQuery } from '@tanstack/react-query';
import { websiteApi } from '../api/website.api';
import type { PublicBookingRequest } from '../types/website.types';

export function usePublicSite(slug: string) {
  return useQuery({ queryKey: ['public-site', slug], queryFn: () => websiteApi.site(slug) });
}
export function usePublicDoctors(slug: string) {
  return useQuery({ queryKey: ['public-doctors', slug], queryFn: () => websiteApi.doctors(slug) });
}
export function usePublicServices(slug: string) {
  return useQuery({ queryKey: ['public-services', slug], queryFn: () => websiteApi.services(slug) });
}
export function usePublicBranches(slug: string) {
  return useQuery({ queryKey: ['public-branches', slug], queryFn: () => websiteApi.branches(slug) });
}
export function useRequestBooking(slug: string) {
  return useMutation({ mutationFn: (body: PublicBookingRequest) => websiteApi.requestBooking(slug, body) });
}
