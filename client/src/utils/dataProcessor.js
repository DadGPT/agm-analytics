/**
 * Data Processing Utilities
 * Handles CSV data transformation into nested architecture
 * Prevents double-counting by aggregating from bottom-up (Ad -> Ad Group -> Campaign)
 */

/**
 * Initialize empty data structure
 */
export const initializeDataStructure = () => ({
  meta: {
    platform: 'Meta',
    campaignTypes: {
      boostedPosts: {
        type: 'Boosted Posts',
        campaigns: {},
        metrics: null
      },
      darkAds: {
        type: 'Dark Ads',
        campaigns: {},
        metrics: null
      }
    },
    metrics: null
  },
  google: {
    platform: 'Google Ads',
    campaignTypes: {
      search: {
        type: 'Search',
        campaigns: {},
        metrics: null
      },
      display: {
        type: 'Display',
        campaigns: {},
        metrics: null
      }
    },
    metrics: null
  }
});

/**
 * Determine campaign type from campaign data
 */
export const determineCampaignType = (platform, campaignData) => {
  if (platform === 'meta') {
    // Check campaign name for boosted post indicators
    const campaignName = (campaignData['Campaign name'] || campaignData.campaign_name || campaignData.Campaign || '').toLowerCase();

    // If campaign name contains "post" or "instagram post", it's a boosted post
    if (campaignName.includes('instagram post') || campaignName.includes('post')) {
      console.log(`Campaign "${campaignData['Campaign name'] || campaignData.campaign_name}" classified as BOOSTED POST`);
      return 'boostedPosts';
    }

    // Otherwise it's a dark ad
    console.log(`Campaign "${campaignData['Campaign name'] || campaignData.campaign_name}" classified as DARK AD`);
    return 'darkAds';
  } else if (platform === 'google') {
    // Determine search vs display from campaign type or network
    const type = (campaignData.campaign_type || campaignData.network_type || '').toLowerCase();
    return type.includes('search') ? 'search' : 'display';
  }
  return null;
};

/**
 * Extract identifiers from CSV row based on platform format
 */
const extractIdentifiers = (row, platform) => {
  if (platform === 'meta') {
    // Meta Ad-level exports often don't include campaign info
    // Use Ad Set name as campaign fallback (Campaign CSV will provide real campaign names later)
    const adGroupId = row.adset_id || row['Ad set name'] || row['Ad set'];
    const adId = row.ad_id || row['Ad name'] || row['Ad'];

    // If no campaign field exists, use ad set name as campaign ID
    // This groups ads by their ad set at campaign level
    let campaignId = row.campaign_id || row['Campaign name'] || row['Campaign'];
    if (!campaignId && adGroupId) {
      // Use ad set name as temporary campaign ID
      campaignId = adGroupId;
      console.log('INFO: No campaign field in Ad CSV, using Ad Set as campaign grouping');
    }

    return {
      campaignId,
      adGroupId,
      adId,
      campaignName: row.campaign_name || row['Campaign name'] || row['Campaign'] || campaignId || 'Unknown Campaign',
      adGroupName: row.adset_name || row['Ad set name'] || row['Ad set'] || adGroupId || 'Unknown Ad Set',
      adName: row.ad_name || row['Ad name'] || row['Ad'] || adId || 'Unknown Ad'
    };
  } else if (platform === 'google') {
    return {
      campaignId: row.campaign_id || row['Campaign ID'] || null,
      adGroupId: row.ad_group_id || row['Ad group ID'] || null,
      adId: row.ad_id || row['Ad ID'] || null,
      campaignName: row.campaign || row['Campaign'] || 'Unknown Campaign',
      adGroupName: row.ad_group || row['Ad group'] || 'Unknown Ad Group',
      adName: row.ad || row['Ad'] || 'Unknown Ad'
    };
  }
  return null;
};

/**
 * Process Ad-level CSV data (SOURCE OF TRUTH for metrics)
 */
export const processAdData = (csvData, platform, dataStructure) => {
  console.log(`Processing ${csvData.length} ads for ${platform}`);

  csvData.forEach(row => {
    // Skip empty rows
    if (!row || Object.keys(row).length === 0) return;

    // Extract IDs using new helper function
    const ids = extractIdentifiers(row, platform);
    if (!ids || !ids.campaignId || !ids.adGroupId || !ids.adId) {
      console.warn('Missing IDs in ad row:', row);
      return;
    }

    const { campaignId, adGroupId, adId, campaignName, adGroupName, adName } = ids;

    // Determine campaign type
    const campaignType = determineCampaignType(platform, row);
    if (!campaignType) return;

    // Navigate to campaign type
    const platformData = dataStructure[platform];
    const typeData = platformData.campaignTypes[campaignType];

    // Create campaign if doesn't exist
    if (!typeData.campaigns[campaignId]) {
      typeData.campaigns[campaignId] = {
        id: campaignId,
        name: campaignName,
        type: campaignType,
        status: row.campaign_status || row['Campaign delivery'] || row['Campaign status'] || 'UNKNOWN',
        objective: row.objective || row.campaign_type || row['Objective'] || '',
        metrics: null, // Will be calculated from ad groups
        dateRange: {},
        adGroups: {}
      };
    }

    // Create ad group if doesn't exist
    const campaign = typeData.campaigns[campaignId];
    if (!campaign.adGroups[adGroupId]) {
      campaign.adGroups[adGroupId] = {
        id: adGroupId,
        name: adGroupName,
        parentCampaignId: campaignId,
        status: row.adset_status || row['Ad set delivery'] || row.ad_group_status || row['Ad group status'] || 'UNKNOWN',
        metrics: null, // Will be calculated from ads
        ads: {}
      };
    }

    // Extract ad ID for generating platform links
    const metaAdId = row['Ad ID'] || row.ad_id || row['ad_id'] || '';

    // Generate Meta Ads Manager link if we have an ad ID
    let adLink = '';
    if (platform === 'meta' && metaAdId) {
      const accountId = '750020048830881';
      adLink = `https://business.facebook.com/adsmanager/manage/ads?act=${accountId}&selected_ad_ids=${metaAdId}`;
    } else if (platform === 'google') {
      // For Google, look for existing URL fields
      adLink = row['Ad preview link'] || row['Preview link'] || row['Link'] ||
               row.ad_preview_link || row.preview_link || row.link ||
               row['URL'] || row.url || row.final_url || row['Final URL'] || '';
    }

    // Debug: Log if we found/generated a link
    if (adLink) {
      console.log(`Generated ad link for "${adName}":`, adLink);
    } else {
      console.log(`No ad ID found for "${adName}", available fields:`, Object.keys(row).filter(k => k.toLowerCase().includes('id')));
    }

    // Create ad with metrics (SOURCE OF TRUTH)
    const adGroup = campaign.adGroups[adGroupId];
    adGroup.ads[adId] = {
      id: adId,
      name: adName,
      parentAdGroupId: adGroupId,
      parentCampaignId: campaignId,
      status: row.ad_status || row['Ad delivery'] || row['Ad status'] || 'UNKNOWN',
      creativeType: row.ad_type || row.creative_type || row['Ad type'] || '',
      adLink: adLink,
      startDate: row['Reporting starts'] || row['Start date'] || row.start_date || null,
      endDate: row['Reporting ends'] || row['End date'] || row.end_date || row['Ends'] || null,
      metrics: extractMetrics(row, platform)
    };
  });

  console.log(`Processed ads for ${platform}`);
  return dataStructure;
};

/**
 * Process Ad Group/Ad Set CSV data
 * IMPORTANT: This reorganizes the hierarchy when Ad CSV lacks campaign info
 */
export const processAdGroupData = (csvData, platform, dataStructure) => {
  console.log(`Processing ${csvData.length} ad groups for ${platform}`);

  csvData.forEach(row => {
    if (!row || Object.keys(row).length === 0) return;

    // Extract identifiers
    const ids = extractIdentifiers(row, platform);
    if (!ids || !ids.adGroupId) return;

    const { campaignId, adGroupId, campaignName, adGroupName } = ids;

    // If Ad CSV didn't have campaign info, we used adGroup as campaign
    // Now we need to move ad groups to their proper campaigns
    const campaignType = determineCampaignType(platform, row);
    if (!campaignType) return;

    const typeData = dataStructure[platform].campaignTypes[campaignType];

    // Check if ad group exists under wrong campaign (when adGroupId was used as campaignId)
    const existingCampaignWithAdGroup = typeData.campaigns[adGroupId];

    if (existingCampaignWithAdGroup && campaignId && campaignId !== adGroupId) {
      // Move ad group to proper campaign
      console.log(`Reorganizing: Moving ad group "${adGroupName}" to campaign "${campaignName}"`);

      // Create proper campaign if it doesn't exist
      if (!typeData.campaigns[campaignId]) {
        typeData.campaigns[campaignId] = {
          id: campaignId,
          name: campaignName,
          type: campaignType,
          status: row.campaign_status || row['Campaign delivery'] || row['Campaign status'] || 'UNKNOWN',
          objective: row.objective || row.campaign_type || row['Objective'] || '',
          metrics: null,
          dateRange: {},
          adGroups: {}
        };
      }

      // Move the ad group from the temporary campaign to the proper campaign
      const adGroupToMove = existingCampaignWithAdGroup.adGroups[adGroupId];
      if (adGroupToMove) {
        typeData.campaigns[campaignId].adGroups[adGroupId] = adGroupToMove;
        adGroupToMove.parentCampaignId = campaignId;
        adGroupToMove.name = adGroupName;

        // Update all ads to point to correct campaign
        Object.values(adGroupToMove.ads || {}).forEach(ad => {
          ad.parentCampaignId = campaignId;
        });
      }

      // Remove the temporary campaign
      delete typeData.campaigns[adGroupId];
    } else if (typeData.campaigns[campaignId]?.adGroups[adGroupId]) {
      // Just update metadata for existing ad group
      const adGroup = typeData.campaigns[campaignId].adGroups[adGroupId];
      adGroup.name = adGroupName || adGroup.name;
      adGroup.status = row.adset_status || row['Ad set delivery'] || row.ad_group_status || row['Ad group status'] || adGroup.status;
    }
  });

  return dataStructure;
};

/**
 * Process Campaign CSV data (METADATA ONLY, not metrics)
 */
export const processCampaignData = (csvData, platform, dataStructure) => {
  console.log(`Processing ${csvData.length} campaigns for ${platform} (metadata only)`);

  csvData.forEach(row => {
    if (!row || Object.keys(row).length === 0) return;

    // Extract identifiers
    const ids = extractIdentifiers(row, platform);
    if (!ids || !ids.campaignId) return;

    const { campaignId, campaignName } = ids;

    const campaignType = determineCampaignType(platform, row);
    if (!campaignType) return;

    const typeData = dataStructure[platform].campaignTypes[campaignType];

    // Update campaign metadata only (metrics will be calculated from ad groups)
    if (typeData.campaigns[campaignId]) {
      const campaign = typeData.campaigns[campaignId];
      campaign.name = campaignName || campaign.name;
      campaign.status = row.campaign_status || row['Campaign delivery'] || row['Campaign status'] || campaign.status;
      campaign.objective = row.objective || row.campaign_type || row['Objective'] || campaign.objective;
      // NOTE: We explicitly DO NOT update metrics from this CSV
    }
  });

  return dataStructure;
};

/**
 * Extract metrics from a CSV row based on platform
 */
const extractMetrics = (row, platform) => {
  if (platform === 'meta') {
    // Use exact field names from Meta's Ad export CSV
    const impressions = parseNumber(row['Impressions'] || row.impressions);
    const reach = parseNumber(row['Reach'] || row.reach);
    const clicks = parseNumber(row['Link clicks'] || row['Clicks'] || row.clicks || row.link_clicks);
    const spend = parseNumber(row['Amount spent (USD)'] || row['Amount spent'] || row.spend || row.amount_spent);
    const conversions = parseNumber(row['Results'] || row['Conversions'] || row.conversions || row.actions);
    const costPerResult = parseNumber(row['Cost per results'] || row['Cost per result'] || row.cost_per_result);

    return {
      impressions,
      reach,
      clicks,
      spend,
      conversions,
      // Calculate CTR if we have impressions and clicks
      ctr: (clicks && impressions) ? (clicks / impressions) * 100 : 0,
      // Calculate CPC if we have spend and clicks
      cpc: (spend && clicks) ? spend / clicks : 0,
      // Calculate CPM if we have spend and impressions
      cpm: (spend && impressions) ? (spend / impressions) * 1000 : 0,
      // Use provided cost per result or calculate from spend/conversions
      costPerResult: costPerResult || ((spend && conversions) ? spend / conversions : 0),
      // Calculate conversion rate if we have conversions and clicks
      conversionRate: (conversions && clicks) ? (conversions / clicks) * 100 : 0
    };
  } else if (platform === 'google') {
    return {
      impressions: parseNumber(row.impressions || row['Impressions'] || row['Impr.']),
      clicks: parseNumber(row.clicks || row['Clicks']),
      cost: parseNumber(row.cost || row['Cost'] || row['Spend']),
      conversions: parseNumber(row.conversions || row['Conversions'] || row['Conv.']),
      conversionValue: parseNumber(row.conversion_value || row.conv_value || row['Conversion value'] || row['Conv. value']),
      ctr: parseNumber(row.ctr || row['CTR'] || row['Click-through rate']),
      avgCpc: parseNumber(row.avg_cpc || row.average_cpc || row['Avg. CPC'] || row['Average CPC']),
      costPerConversion: parseNumber(row.cost_per_conversion || row.cost_conv || row['Cost / conv.'] || row['Cost per conversion']),
      conversionRate: parseNumber(row.conversion_rate || row.conv_rate || row['Conv. rate'] || row['Conversion rate']),
      impressionShare: parseNumber(row.impression_share || row.search_impr_share || row['Impr. share'] || row['Search Impr. share'])
    };
  }
  return {};
};

/**
 * Parse number from string, handling currency and percentage formats
 */
const parseNumber = (value) => {
  if (value === null || value === undefined || value === '') return 0;
  if (typeof value === 'number') return value;

  // Remove currency symbols, commas, and percentage signs
  const cleaned = String(value).replace(/[$,€£¥%]/g, '').trim();
  const parsed = parseFloat(cleaned);

  return isNaN(parsed) ? 0 : parsed;
};

/**
 * Get earliest start date and latest end date from array of items
 */
const aggregateDates = (items) => {
  const startDates = items.map(item => item.startDate).filter(Boolean);
  const endDates = items.map(item => item.endDate).filter(Boolean);

  return {
    startDate: startDates.length > 0 ? startDates.sort()[0] : null,
    endDate: endDates.length > 0 ? endDates.sort().reverse()[0] : null
  };
};

/**
 * Aggregate metrics and dates from children (bottom-up aggregation)
 */
export const aggregateMetrics = (dataStructure) => {
  console.log('Starting bottom-up metric and date aggregation...');

  ['meta', 'google'].forEach(platform => {
    const platformData = dataStructure[platform];

    Object.keys(platformData.campaignTypes).forEach(typeKey => {
      const typeData = platformData.campaignTypes[typeKey];
      const campaigns = typeData.campaigns;

      Object.values(campaigns).forEach(campaign => {
        // Step 1: Aggregate Ad Group metrics and dates from Ads
        Object.values(campaign.adGroups).forEach(adGroup => {
          const ads = Object.values(adGroup.ads);
          adGroup.metrics = sumMetrics(ads.map(ad => ad.metrics));
          const dates = aggregateDates(ads);
          adGroup.startDate = dates.startDate;
          adGroup.endDate = dates.endDate;
        });

        // Step 2: Aggregate Campaign metrics and dates from Ad Groups
        const adGroups = Object.values(campaign.adGroups);
        campaign.metrics = sumMetrics(adGroups.map(ag => ag.metrics));
        const dates = aggregateDates(adGroups);
        campaign.startDate = dates.startDate;
        campaign.endDate = dates.endDate;
      });

      // Step 3: Aggregate Campaign Type metrics from Campaigns
      typeData.metrics = sumMetrics(Object.values(campaigns).map(c => c.metrics));
    });

    // Step 4: Aggregate Platform metrics from Campaign Types
    platformData.metrics = sumMetrics(
      Object.values(platformData.campaignTypes).map(type => type.metrics)
    );
  });

  console.log('Metric and date aggregation complete');
  return dataStructure;
};

/**
 * Sum metrics from an array of metric objects
 */
const sumMetrics = (metricsArray) => {
  if (!metricsArray || metricsArray.length === 0) return null;

  const result = {};
  const allKeys = new Set();

  // Collect all metric keys
  metricsArray.forEach(metrics => {
    if (metrics) {
      Object.keys(metrics).forEach(key => allKeys.add(key));
    }
  });

  // Sum each metric
  allKeys.forEach(key => {
    result[key] = metricsArray.reduce((sum, metrics) => {
      return sum + (metrics?.[key] || 0);
    }, 0);
  });

  // Calculate derived metrics
  if (result.clicks && result.impressions) {
    result.ctr = (result.clicks / result.impressions) * 100;
  }
  if (result.cost && result.clicks) {
    result.avgCpc = result.cost / result.clicks;
  }
  if (result.spend && result.clicks) {
    result.cpc = result.spend / result.clicks;
  }
  if (result.conversions && result.clicks) {
    result.conversionRate = (result.conversions / result.clicks) * 100;
  }

  return result;
};

/**
 * Process Campaign CSV data with metrics (NEW: campaigns are now the source of truth)
 */
export const processCampaignDataWithMetrics = (csvData, platform, dataStructure) => {
  console.log(`Processing ${csvData.length} campaigns with metrics for ${platform}`);

  csvData.forEach(row => {
    if (!row || Object.keys(row).length === 0) return;

    // Extract campaign name and ID
    const campaignName = row['Campaign name'] || row['Campaign'] || row.campaign_name || row.campaign;
    const campaignId = row['Campaign ID'] || row.campaign_id || campaignName; // Use name as ID if no ID field

    if (!campaignId) {
      console.warn('Missing campaign identifier in row:', row);
      return;
    }

    // Determine campaign type
    const campaignType = determineCampaignType(platform, row);
    if (!campaignType) return;

    // Extract dates - Meta uses "Starts" and "Ends" for campaign data
    const startDate = row['Starts'] || row['Reporting starts'] || row['Start date'] || row.start_date || row.reporting_starts || null;
    const endDate = row['Ends'] || row['Reporting ends'] || row['End date'] || row.end_date || row.reporting_ends || null;

    // DEBUG: Log date extraction
    console.log(`Campaign "${campaignName}" dates:`, {
      startDate,
      endDate,
      availableDateFields: Object.keys(row).filter(k =>
        k.toLowerCase().includes('date') ||
        k.toLowerCase().includes('start') ||
        k.toLowerCase().includes('end') ||
        k.toLowerCase().includes('report')
      )
    });

    // Navigate to campaign type
    const platformData = dataStructure[platform];
    const typeData = platformData.campaignTypes[campaignType];

    // Create campaign with metrics from CSV
    typeData.campaigns[campaignId] = {
      id: campaignId,
      name: campaignName,
      type: campaignType,
      status: row['Campaign delivery'] || row['Campaign status'] || row.campaign_status || row.status || 'UNKNOWN',
      objective: row['Objective'] || row.objective || row.campaign_type || '',
      startDate: startDate,
      endDate: endDate,
      metrics: extractMetrics(row, platform),
      dateRange: {},
      adGroups: {} // Empty since we're not using ad groups anymore
    };
  });

  console.log(`Processed campaigns for ${platform}`);
  return dataStructure;
};

/**
 * Main processing function - now only uses Campaign CSVs
 */
export const processAllData = (uploadedFiles) => {
  console.log('=== Starting Data Processing (Campaign-level only) ===');

  let dataStructure = initializeDataStructure();

  // Process Campaign CSVs with metrics (campaigns are now the source of truth)
  if (uploadedFiles.metaCampaign) {
    dataStructure = processCampaignDataWithMetrics(uploadedFiles.metaCampaign.data, 'meta', dataStructure);
  }
  if (uploadedFiles.googleCampaign) {
    dataStructure = processCampaignDataWithMetrics(uploadedFiles.googleCampaign.data, 'google', dataStructure);
  }

  // Aggregate platform-level metrics from campaigns
  ['meta', 'google'].forEach(platform => {
    const platformData = dataStructure[platform];
    let totalSpend = 0, totalImpressions = 0, totalClicks = 0;

    Object.keys(platformData.campaignTypes).forEach(typeKey => {
      const typeData = platformData.campaignTypes[typeKey];
      let typeSpend = 0, typeImpressions = 0, typeClicks = 0;

      Object.values(typeData.campaigns).forEach(campaign => {
        const m = campaign.metrics || {};
        typeSpend += m.spend || m.cost || 0;
        typeImpressions += m.impressions || 0;
        typeClicks += m.clicks || 0;
      });

      typeData.metrics = {
        spend: typeSpend,
        cost: typeSpend,
        impressions: typeImpressions,
        clicks: typeClicks,
        ctr: typeImpressions > 0 ? (typeClicks / typeImpressions) * 100 : 0
      };

      totalSpend += typeSpend;
      totalImpressions += typeImpressions;
      totalClicks += typeClicks;
    });

    platformData.metrics = {
      spend: totalSpend,
      cost: totalSpend,
      impressions: totalImpressions,
      clicks: totalClicks,
      ctr: totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0
    };
  });

  console.log('=== Data Processing Complete ===');

  // Log hierarchy statistics for debugging
  ['meta', 'google'].forEach(platform => {
    const platformData = dataStructure[platform];
    console.log(`\n${platform.toUpperCase()} Hierarchy:`);

    Object.keys(platformData.campaignTypes).forEach(typeKey => {
      const typeData = platformData.campaignTypes[typeKey];
      const campaignCount = Object.keys(typeData.campaigns).length;
      console.log(`  ${typeData.type}: ${campaignCount} campaigns`);

      Object.values(typeData.campaigns).forEach((campaign, idx) => {
        const adGroupCount = Object.keys(campaign.adGroups).length;
        const totalAds = Object.values(campaign.adGroups).reduce((sum, ag) => sum + Object.keys(ag.ads).length, 0);
        if (idx < 3) { // Show first 3 campaigns
          console.log(`    - "${campaign.name}": ${adGroupCount} ad groups, ${totalAds} ads`);
        }
      });
    });
  });

  console.log('\nFinal structure:', dataStructure);
  return dataStructure;
};
