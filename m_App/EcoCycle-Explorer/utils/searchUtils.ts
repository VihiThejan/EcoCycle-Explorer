export interface SearchFilters {
  category?: string;
  minRating?: number;
  maxDistance?: number;
  hasEntryFee?: boolean;
  sortBy?: 'distance' | 'rating' | 'name' | 'visitCount';
}

export interface SearchResult<T> {
  items: T[];
  totalCount: number;
  hasMore: boolean;
}

export class SearchUtility {
  static filterAttractions<T extends { 
    name: string; 
    category: string; 
    rating: number; 
    distance?: string | number;
    entryFee?: string;
  }>(
    items: T[], 
    query: string, 
    filters: SearchFilters = {}
  ): T[] {
    let filtered = [...items];

    // Text search
    if (query.trim()) {
      const searchTerms = query.toLowerCase().split(' ');
      filtered = filtered.filter(item => {
        const searchText = `${item.name} ${item.category}`.toLowerCase();
        return searchTerms.every(term => searchText.includes(term));
      });
    }

    // Category filter
    if (filters.category && filters.category !== 'All') {
      filtered = filtered.filter(item => item.category === filters.category);
    }

    // Rating filter
    if (filters.minRating) {
      filtered = filtered.filter(item => item.rating >= filters.minRating!);
    }

    // Distance filter
    if (filters.maxDistance) {
      filtered = filtered.filter(item => {
        if (!item.distance) return false;
        const distance = parseFloat(item.distance.toString().replace(' km', ''));
        return distance <= filters.maxDistance!;
      });
    }

    // Entry fee filter
    if (filters.hasEntryFee !== undefined) {
      filtered = filtered.filter(item => 
        filters.hasEntryFee ? !!item.entryFee : !item.entryFee
      );
    }

    // Sort results
    if (filters.sortBy) {
      filtered.sort((a, b) => {
        switch (filters.sortBy) {
          case 'distance':
            const distA = parseFloat(a.distance?.toString().replace(' km', '') || '999');
            const distB = parseFloat(b.distance?.toString().replace(' km', '') || '999');
            return distA - distB;
          case 'rating':
            return b.rating - a.rating;
          case 'name':
            return a.name.localeCompare(b.name);
          case 'visitCount':
            return (b as any).visitCount - (a as any).visitCount;
          default:
            return 0;
        }
      });
    }

    return filtered;
  }

  static debounce<T extends (...args: any[]) => any>(
    func: T,
    delay: number
  ): (...args: Parameters<T>) => void {
    let timeoutId: NodeJS.Timeout;
    return (...args: Parameters<T>) => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => func(...args), delay);
    };
  }
}