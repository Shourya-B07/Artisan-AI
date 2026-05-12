import React, { useState, useEffect } from 'react';
import { TrendingUp, BarChart3, Users, MapPin, Clock, IndianRupee, AlertTriangle, Star, X, ChevronDown, Search } from 'lucide-react';
import { api } from '../../services/api';

interface MarketTrend {
  id: number;
  trend: string;
  type: 'trending' | 'seasonal' | 'opportunity';
  color: string;
  growth: string;
  region: string;
}

interface RegionalInsight {
  region: string;
  demand: string;
  competition: string;
  priceRange: string;
  seasonality: string;
  opportunities: string[];
}

interface PriceAlert {
  product: string;
  region: string;
  currentPrice: string;
  trend: 'up' | 'down' | 'stable';
  change: string;
  alert: 'high' | 'medium' | 'low';
}

const MarketIntelligence: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'trends' | 'insights' | 'pricing' | 'recommendations'>('trends');
  const [loading, setLoading] = useState(false);
  const [marketTrends, setMarketTrends] = useState<MarketTrend[]>([]);
  const [regionalInsights, setRegionalInsights] = useState<RegionalInsight[]>([]);
  const [priceAlerts, setPriceAlerts] = useState<PriceAlert[]>([]);
  const [recommendations, setRecommendations] = useState<{
    high: string[];
    medium: string[];
    longTerm: string[];
  }>({ high: [], medium: [], longTerm: [] });
  const [selectedRegions, setSelectedRegions] = useState<string[]>(['Uttarakhand', 'Punjab', 'Gujarat']);
  const [lastUpdated, setLastUpdated] = useState<string>(new Date().toLocaleTimeString());
  const [isRegionDropdownOpen, setIsRegionDropdownOpen] = useState(false);
  const [regionSearchQuery, setRegionSearchQuery] = useState('');

  const INDIAN_STATES = [
    'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 
    'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 
    'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 
    'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 
    'Uttarakhand', 'West Bengal', 'Delhi NCR'
  ];

  useEffect(() => {
    fetchMarketIntelligence();
  }, []);

  const fetchMarketIntelligence = async () => {
    setLoading(true);
    
    try {
      const regionParam = selectedRegions.length > 0 ? `?regions=${selectedRegions.join(',')}` : '';
      const response = await api.get(`/market/intelligence${regionParam}`);
      if (response.data.success) {
        const { marketTrends, regionalInsights, priceAlerts, recommendations } = response.data.data;
        setMarketTrends(marketTrends);
        setRegionalInsights(regionalInsights);
        setPriceAlerts(priceAlerts);
        if (recommendations) {
          setRecommendations(recommendations);
        }
        setLastUpdated(new Date().toLocaleTimeString());
      }
    } catch (error) {
      console.error('Failed to fetch market intelligence:', error);
    } finally {
      setLoading(false);
    }
  };

  const getTrendIcon = (type: string) => {
    switch (type) {
      case 'trending':
        return <TrendingUp className="w-4 h-4" />;
      case 'seasonal':
        return <Clock className="w-4 h-4" />;
      case 'opportunity':
        return <Star className="w-4 h-4" />;
      default:
        return <BarChart3 className="w-4 h-4" />;
    }
  };

  const getTrendColor = (color: string) => {
    const colorMap: { [key: string]: string } = {
      red: 'bg-red-50 border-red-200 text-red-800',
      blue: 'bg-blue-50 border-blue-200 text-blue-800',
      purple: 'bg-purple-50 border-purple-200 text-purple-800',
      green: 'bg-green-50 border-green-200 text-green-800',
      orange: 'bg-orange-50 border-orange-200 text-orange-800'
    };
    return colorMap[color] || 'bg-gray-50 border-gray-200 text-gray-800';
  };

  const getPriceAlertColor = (alert: string) => {
    switch (alert) {
      case 'high':
        return 'bg-red-50 border-red-200 text-red-800';
      case 'medium':
        return 'bg-yellow-50 border-yellow-200 text-yellow-800';
      case 'low':
        return 'bg-green-50 border-green-200 text-green-800';
      default:
        return 'bg-gray-50 border-gray-200 text-gray-800';
    }
  };

  // Automatically refresh when regions change
  useEffect(() => {
    fetchMarketIntelligence();
  }, [selectedRegions]);

  const renderTrends = () => (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-800">Market Trends</h3>
          <p className="text-sm text-gray-500">Real-time analysis for {selectedRegions.length === 0 ? 'All Regions' : selectedRegions.join(', ')}</p>
        </div>
        
        <div className="flex items-center gap-3">
          {/* Reuse the same dropdown logic for Trends tab */}
          <div className="relative w-48">
            <button
              onClick={() => setIsRegionDropdownOpen(!isRegionDropdownOpen)}
              className="w-full flex items-center justify-between bg-white border border-gray-300 rounded-lg px-3 py-1.5 hover:border-blue-400 transition-all focus:outline-none"
            >
              <div className="flex items-center text-xs text-gray-700 truncate">
                <MapPin className="w-3 h-3 text-blue-500 mr-2" />
                <span>{selectedRegions.length || 'All'} Regions</span>
              </div>
              <ChevronDown className="w-3 h-3 text-gray-400" />
            </button>
            {isRegionDropdownOpen && (
              <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-xl max-h-48 overflow-y-auto">
                {INDIAN_STATES.map(state => (
                  <button
                    key={state}
                    onClick={() => {
                      const newRegions = selectedRegions.includes(state)
                        ? selectedRegions.filter(r => r !== state)
                        : [...selectedRegions, state];
                      setSelectedRegions(newRegions);
                    }}
                    className="w-full flex items-center px-3 py-2 text-xs text-left hover:bg-blue-50"
                  >
                    <div className={`w-3 h-3 rounded border mr-2 flex items-center justify-center ${
                      selectedRegions.includes(state) ? 'bg-blue-600 border-blue-600' : 'border-gray-300'
                    }`}>
                      {selectedRegions.includes(state) && <X className="w-2 h-2 text-white" />}
                    </div>
                    {state}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button 
            onClick={fetchMarketIntelligence}
            disabled={loading}
            className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center"
          >
            {loading ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" /> : <TrendingUp className="w-4 h-4 mr-2" />}
            Refresh
          </button>
        </div>
      </div>
      
      {loading ? (
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-2 text-gray-600">Loading market trends...</span>
        </div>
      ) : (
        <div className="grid gap-4">
          {marketTrends.map((trend) => (
            <div
              key={trend.id}
              className={`p-4 rounded-lg border ${getTrendColor(trend.color)} transition-all hover:shadow-md`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-3">
                  {getTrendIcon(trend.type)}
                  <div>
                    <p className="font-medium">{trend.trend}</p>
                    <div className="flex items-center space-x-4 mt-1 text-sm opacity-75">
                      <span className="flex items-center space-x-1">
                        <MapPin className="w-3 h-3" />
                        <span>{trend.region}</span>
                      </span>
                      <span className="flex items-center space-x-1">
                        <TrendingUp className="w-3 h-3" />
                        <span>{trend.growth}</span>
                      </span>
                    </div>
                  </div>
                </div>
                <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                  trend.type === 'trending' ? 'bg-red-100 text-red-800' :
                  trend.type === 'seasonal' ? 'bg-purple-100 text-purple-800' :
                  'bg-blue-100 text-blue-800'
                }`}>
                  {trend.type}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderInsights = () => (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h3 className="text-lg font-semibold text-gray-800">Regional Insights</h3>
        <div className="flex flex-col md:flex-row items-start md:items-center gap-3 bg-gray-50 p-3 rounded-lg border border-gray-200 w-full md:w-auto">
          <div className="relative w-full md:w-64">
            <button
              onClick={() => setIsRegionDropdownOpen(!isRegionDropdownOpen)}
              className="w-full flex items-center justify-between bg-white border border-gray-300 rounded-lg px-3 py-2 hover:border-blue-400 transition-all focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <div className="flex items-center text-sm text-gray-700 truncate">
                <MapPin className="w-4 h-4 text-blue-500 mr-2 flex-shrink-0" />
                <span>
                  {selectedRegions.length === 0 
                    ? 'All Regions' 
                    : `${selectedRegions.length} Regions Selected`}
                </span>
              </div>
              <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${isRegionDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {isRegionDropdownOpen && (
              <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-xl max-h-60 overflow-y-auto">
                <div className="p-2 border-b border-gray-100 sticky top-0 bg-white">
                  <div className="relative">
                    <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Search states..."
                      value={regionSearchQuery}
                      onChange={(e) => setRegionSearchQuery(e.target.value)}
                      className="w-full pl-7 pr-3 py-1.5 text-xs border border-gray-200 rounded-md focus:outline-none focus:border-blue-500"
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>
                </div>
                <div className="py-1">
                  {INDIAN_STATES.filter(s => s.toLowerCase().includes(regionSearchQuery.toLowerCase())).map(state => (
                    <button
                      key={state}
                      onClick={() => {
                        const newRegions = selectedRegions.includes(state)
                          ? selectedRegions.filter(r => r !== state)
                          : [...selectedRegions, state];
                        setSelectedRegions(newRegions);
                      }}
                      className="w-full flex items-center px-3 py-2 text-sm text-left hover:bg-blue-50 group"
                    >
                      <div className={`w-4 h-4 rounded border mr-3 flex items-center justify-center transition-colors ${
                        selectedRegions.includes(state) ? 'bg-blue-600 border-blue-600' : 'border-gray-300 group-hover:border-blue-400'
                      }`}>
                        {selectedRegions.includes(state) && <X className="w-3 h-3 text-white" />}
                      </div>
                      <span className={selectedRegions.includes(state) ? 'text-blue-700 font-medium' : 'text-gray-700'}>
                        {state}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          
          <div className="flex flex-wrap gap-1 max-w-md overflow-x-auto pb-1">
            {selectedRegions.map(region => (
              <span key={region} className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-100 text-blue-700 text-[10px] font-medium rounded-full border border-blue-200 flex-shrink-0">
                {region}
                <button 
                  onClick={() => setSelectedRegions(selectedRegions.filter(r => r !== region))}
                  className="hover:text-blue-900"
                >
                  <X className="w-2 h-2" />
                </button>
              </span>
            ))}
          </div>

          <button 
            onClick={fetchMarketIntelligence}
            className="px-6 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 shadow-sm hover:shadow-md transition-all whitespace-nowrap"
          >
            Update Insights
          </button>
        </div>
      </div>
      
      {/* Click outside to close dropdown */}
      {isRegionDropdownOpen && (
        <div 
          className="fixed inset-0 z-40" 
          onClick={() => setIsRegionDropdownOpen(false)}
        />
      )}

      <div className="grid gap-6">
        {regionalInsights.map((insight, index) => (
          <div key={index} className="bg-white rounded-lg border border-gray-200 p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-center space-x-2 mb-4">
              <MapPin className="w-5 h-5 text-blue-600" />
              <h4 className="text-xl font-semibold text-gray-800">{insight.region}</h4>
            </div>
            
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-3">
                <div>
                  <p className="text-sm font-medium text-gray-600">Market Demand</p>
                  <p className="text-gray-800">{insight.demand}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Competition Level</p>
                  <p className="text-gray-800">{insight.competition}</p>
                </div>
              </div>
              
              <div className="space-y-3">
                <div>
                  <p className="text-sm font-medium text-gray-600">Price Range</p>
                  <p className="text-gray-800 flex items-center">
                    <IndianRupee className="w-4 h-4 mr-1" />
                    {insight.priceRange}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Seasonality</p>
                  <p className="text-gray-800">{insight.seasonality}</p>
                </div>
              </div>
            </div>
            
            <div className="mt-4">
              <p className="text-sm font-medium text-gray-600 mb-2">Market Opportunities</p>
              <div className="flex flex-wrap gap-2">
                {insight.opportunities.map((opp, oppIndex) => (
                  <span
                    key={oppIndex}
                    className="px-3 py-1 bg-blue-50 text-blue-800 text-sm rounded-full border border-blue-200"
                  >
                    {opp}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderPricing = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-800">Price Intelligence & Alerts</h3>
        <div className="flex items-center space-x-2 text-sm text-gray-600">
          <Clock className="w-4 h-4" />
          <span>Last updated: {lastUpdated}</span>
        </div>
      </div>
      
      <div className="grid gap-4">
        {priceAlerts.map((alert, index) => (
          <div
            key={index}
            className={`p-4 rounded-lg border ${getPriceAlertColor(alert.alert)}`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <AlertTriangle className="w-5 h-5" />
                <div>
                  <p className="font-medium">{alert.product}</p>
                  <p className="text-sm opacity-75">{alert.region}</p>
                </div>
              </div>
              
              <div className="text-right">
                <p className="font-semibold text-lg">{alert.currentPrice}</p>
                <div className="flex items-center space-x-1 text-sm">
                  <span className={`flex items-center ${
                    alert.trend === 'up' ? 'text-red-600' :
                    alert.trend === 'down' ? 'text-green-600' :
                    'text-gray-600'
                  }`}>
                    <TrendingUp className={`w-3 h-3 mr-1 ${
                      alert.trend === 'down' ? 'transform rotate-180' : ''
                    }`} />
                    {alert.change}
                  </span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
      
      <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
        <h4 className="font-semibold text-blue-800 mb-2">Pricing Recommendations</h4>
        <ul className="space-y-1 text-blue-700 text-sm">
          <li>• Consider reducing prices by 5-8% in high-competition markets</li>
          <li>• Premium pricing opportunity in Uttarakhand (low competition)</li>
          <li>• Festival season pricing can be 20-30% higher than regular</li>
          <li>• Bundle offerings work well in Gujarat market</li>
        </ul>
      </div>
    </div>
  );

  const renderRecommendations = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-800">AI-Powered Recommendations</h3>
        <button 
          onClick={fetchMarketIntelligence}
          className="text-sm text-blue-600 hover:text-blue-800 font-medium"
        >
          Regenerate Insights
        </button>
      </div>
      
      <div className="grid gap-4">
        {recommendations.high.length > 0 && (
          <div className="bg-green-50 rounded-lg p-4 border border-green-200">
            <div className="flex items-center space-x-2 mb-3">
              <Star className="w-5 h-5 text-green-600" />
              <h4 className="font-semibold text-green-800">High Priority Actions</h4>
            </div>
            <ul className="space-y-2 text-green-700">
              {recommendations.high.map((rec, i) => (
                <li key={i} className="flex items-start space-x-2">
                  <span className="w-2 h-2 bg-green-600 rounded-full mt-2"></span>
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        
        {recommendations.medium.length > 0 && (
          <div className="bg-yellow-50 rounded-lg p-4 border border-yellow-200">
            <div className="flex items-center space-x-2 mb-3">
              <AlertTriangle className="w-5 h-5 text-yellow-600" />
              <h4 className="font-semibold text-yellow-800">Medium Priority</h4>
            </div>
            <ul className="space-y-2 text-yellow-700">
              {recommendations.medium.map((rec, i) => (
                <li key={i} className="flex items-start space-x-2">
                  <span className="w-2 h-2 bg-yellow-600 rounded-full mt-2"></span>
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        
        {recommendations.longTerm.length > 0 && (
          <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
            <div className="flex items-center space-x-2 mb-3">
              <BarChart3 className="w-5 h-5 text-blue-600" />
              <h4 className="font-semibold text-blue-800">Long-term Opportunities</h4>
            </div>
            <ul className="space-y-2 text-blue-700">
              {recommendations.longTerm.map((rec, i) => (
                <li key={i} className="flex items-start space-x-2">
                  <span className="w-2 h-2 bg-blue-600 rounded-full mt-2"></span>
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {recommendations.high.length === 0 && !loading && (
          <div className="text-center py-8 text-gray-500">
            No recommendations generated. Try selecting more regions or refreshing data.
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Market Intelligence</h2>
        <p className="text-gray-600">Real-time market insights and AI-powered recommendations</p>
      </div>

      {/* Tab Navigation */}
      <div className="flex space-x-1 bg-gray-100 rounded-lg p-1 mb-6">
        {[
          { key: 'trends', label: 'Market Trends', icon: TrendingUp },
          { key: 'insights', label: 'Regional Insights', icon: MapPin },
          { key: 'pricing', label: 'Price Intelligence', icon: IndianRupee },
          { key: 'recommendations', label: 'AI Recommendations', icon: Star }
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as any)}
            className={`flex items-center space-x-2 px-4 py-2 rounded-md font-medium transition-all ${
              activeTab === tab.key
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        {activeTab === 'trends' && renderTrends()}
        {activeTab === 'insights' && renderInsights()}
        {activeTab === 'pricing' && renderPricing()}
        {activeTab === 'recommendations' && renderRecommendations()}
      </div>
    </div>
  );
};

export default MarketIntelligence;