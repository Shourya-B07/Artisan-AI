import React, { useState, useEffect } from 'react';
import { Users, MapPin, Phone, Star, Clock, MessageSquare, Search, Filter, Send, Mail, ExternalLink } from 'lucide-react';
import { api } from '../../services/api';

interface Contact {
  id: number;
  name: string;
  owner: string;
  phone: string;
  email?: string;
  location: string;
  specialty: string;
  aiScore: number;
  reason: string;
  type: 'retailer' | 'wholesaler' | 'distributor' | 'wedding-planner' | 'influencer';
  compatibility?: number;
  bestTime?: string;
  language?: string;
  approach?: string;
  lastContact?: string;
  status: 'new' | 'contacted' | 'responded' | 'meeting-scheduled' | 'partner';
}

interface CommunicationTemplate {
  id: number;
  name: string;
  subject: string;
  content: string;
  type: 'introduction' | 'follow-up' | 'partnership' | 'product-showcase';
  language: 'english' | 'hindi' | 'regional';
}

const SmartNetworking: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'discovery' | 'contacts' | 'templates' | 'communication'>('discovery');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRegion, setSelectedRegion] = useState('uttarakhand');
  const [selectedType, setSelectedType] = useState('retailer');
  const [selectedProduct, setSelectedProduct] = useState('Dhokra Art');
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [filteredContacts, setFilteredContacts] = useState<Contact[]>([]);
  const [templates, setTemplates] = useState<CommunicationTemplate[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<CommunicationTemplate | null>(null);
  const [messageStatus, setMessageStatus] = useState<'idle' | 'sent' | 'draft' | 'sending'>('idle');
  const [isSaving, setIsSaving] = useState(false);
  const [drafts, setDrafts] = useState<any[]>([]);
  const [activeDraftId, setActiveDraftId] = useState<string | null>(null);
  const [messageSubject, setMessageSubject] = useState('');
  const [messageContent, setMessageContent] = useState('');

  useEffect(() => {
    // Initial fetch of templates or existing network
    fetchNetworkingData();
    fetchDrafts();
  }, []);

  const fetchDrafts = async () => {
    try {
      const response = await api.get('/messages');
      if (response.data.success) {
        setDrafts(response.data.data.filter((m: any) => m.status === 'draft'));
      }
    } catch (error) {
      console.error('Failed to fetch drafts:', error);
    }
  };

  useEffect(() => {
    filterContacts();
  }, [contacts, searchQuery, selectedRegion, selectedType]);

  const fetchNetworkingData = async () => {
    // This could fetch saved contacts and templates
    setTemplates([
      {
        id: 1,
        name: "Cultural Introduction",
        subject: "Bringing South Indian Heritage to {Region} - Partnership Opportunity",
        content: `Namaste {OwnerName},

I hope this message finds you well. I am {YourName} from {YourBusiness}, and I specialize in authentic South Indian textiles, particularly {YourSpecialty}.

I've been researching the {Region} market and was impressed by {BusinessName}'s reputation for quality and customer service. Our handcrafted pieces blend traditional artistry with contemporary appeal - something I believe would resonate strongly with your clientele.

Our collection includes:
- Authentic Kanchipuram silk sarees
- Temple jewelry crafted by traditional artisans  
- Regional fusion designs that honor local preferences

I would love to discuss how we can introduce these heritage pieces to your customers while respecting and celebrating {Region}'s unique cultural aesthetics.

Would you be available for a brief conversation this week? I'm confident we can create something beautiful together.

Warm regards,
{YourName}
{YourContact}`,
        type: "introduction",
        language: "english"
      },
      {
        id: 2,
        name: "Hindi Introduction",
        subject: "दक्षिण भारतीय पारंपरिक वस्त्र - साझेदारी का प्रस्ताव",
        content: `नमस्कार {OwnerName} जी,

मैं {YourName} हूं और दक्षिण भारतीय पारंपरिक वस्त्रों का व्यवसाय करता हूं। आपकी दुकान {BusinessName} की {Region} में बहुत अच्छी प्रतिष्ठा है।

हमारे पास हैं:
- शुद्ध काञ्चीपुरम सिल्क साड़ियां
- हस्तनिर्मित मंदिर के आभूषण
- पारंपरिक और आधुनिक डिजाइन का मिश्रण

क्या हम एक बार मिलकर बात कर सकते हैं? मुझे लगता है कि आपके ग्राहकों को हमारे उत्पाद बहुत पसंद आएंगे।

आपका शुभचिंतक,
{YourName}
{YourContact}`,
        type: "introduction",
        language: "hindi"
      }
    ]);
  };

  const discoverContacts = async () => {
    setLoading(true);
    try {
      const response = await api.post('/contacts/discover', {
        region: selectedRegion === 'all' ? 'India' : selectedRegion,
        type: selectedType === 'all' ? 'retailer' : selectedType,
        product: selectedProduct
      });

      if (response.data.success) {
        const discovered = response.data.data.contacts.map((c: any, index: number) => ({
          ...c,
          id: Date.now() + index,
          status: 'new' as const
        }));
        setContacts(discovered);
        setActiveTab('discovery');
      }
    } catch (error) {
      console.error('Failed to discover contacts:', error);
      alert('Failed to discover contacts. Please ensure your backend is running.');
    } finally {
      setLoading(false);
    }
  };

  const filterContacts = () => {
    let filtered = contacts;

    if (searchQuery) {
      filtered = filtered.filter(contact =>
        contact.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        contact.owner.toLowerCase().includes(searchQuery.toLowerCase()) ||
        contact.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
        contact.specialty.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (selectedRegion !== 'all') {
      filtered = filtered.filter(contact =>
        contact.location.toLowerCase().includes(selectedRegion.toLowerCase())
      );
    }

    if (selectedType !== 'all') {
      filtered = filtered.filter(contact => contact.type === selectedType);
    }

    setFilteredContacts(filtered);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'new':
        return 'bg-blue-50 text-blue-800 border-blue-200';
      case 'contacted':
        return 'bg-yellow-50 text-yellow-800 border-yellow-200';
      case 'responded':
        return 'bg-green-50 text-green-800 border-green-200';
      case 'meeting-scheduled':
        return 'bg-purple-50 text-purple-800 border-purple-200';
      case 'partner':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      default:
        return 'bg-gray-50 text-gray-800 border-gray-200';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'retailer':
        return '🏪';
      case 'wholesaler':
        return '📦';
      case 'distributor':
        return '🚛';
      case 'wedding-planner':
        return '💒';
      case 'influencer':
        return '📱';
      default:
        return '👥';
    }
  };

  const updateContactStatus = (contactId: number, newStatus: Contact['status']) => {
    setContacts(prev =>
      prev.map(contact =>
        contact.id === contactId ? { ...contact, status: newStatus } : contact
      )
    );
  };

  const sendMessage = async (contact: Contact, template: CommunicationTemplate) => {
    setIsSaving(true);
    setMessageStatus('sending');
    try {
      await api.post('/messages', {
        contactName: contact.owner,
        businessName: contact.name,
        phone: contact.phone,
        email: contact.email,
        subject: messageSubject,
        content: messageContent,
        status: 'sent'
      });
      updateContactStatus(contact.id, 'contacted');
      setMessageStatus('sent');

      // If we were resuming a draft, delete the old draft after sending
      if (activeDraftId) {
        try {
          await api.delete(`/messages/${activeDraftId}`);
          setActiveDraftId(null);
        } catch (delError) {
          console.error('Failed to delete sent draft:', delError);
        }
      }

      fetchDrafts();
    } catch (error) {
      console.error('Failed to send message:', error);
      setMessageStatus('idle');
      alert('Failed to send message. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const saveDraft = async (contact: Contact, template: CommunicationTemplate) => {
    setIsSaving(true);
    try {
      const payload = {
        contactName: contact.owner,
        businessName: contact.name,
        phone: contact.phone,
        email: contact.email,
        subject: messageSubject,
        content: messageContent,
        status: 'draft'
      };

      if (activeDraftId) {
        await api.put(`/messages/${activeDraftId}`, payload);
      } else {
        await api.post('/messages', payload);
      }

      setMessageStatus('draft');
      fetchDrafts();
    } catch (error) {
      console.error('Failed to save draft:', error);
      alert('Failed to save draft. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const initiateMessage = (contact: Contact, template: CommunicationTemplate) => {
    setSelectedContact(contact);
    setSelectedTemplate(template);
    setActiveDraftId(null); // New message, not a resumed draft
    
    const initialSubject = template.subject.replace('{Region}', contact.location.split(',')[1]?.trim() || 'your region');
    const initialContent = template.content
      .replace('{OwnerName}', contact.owner)
      .replace('{BusinessName}', contact.name)
      .replace(/{Region}/g, contact.location.split(',')[1]?.trim() || 'your region')
      .replace('{YourName}', '[Your Name]')
      .replace('{YourBusiness}', '[Your Business Name]')
      .replace('{YourSpecialty}', '[Your Product Specialty]')
      .replace('{YourContact}', '[Your Contact Information]');
    
    setMessageSubject(initialSubject);
    setMessageContent(initialContent);
    setActiveTab('communication');
    setMessageStatus('idle');
  };

  const resumeDraft = (draft: any) => {
    // Create a pseudo contact from draft data
    const pseudoContact: Contact = {
      id: -1, // Use negative ID for drafts
      name: draft.businessName,
      owner: draft.contactName,
      phone: draft.phone,
      email: draft.email,
      location: '', // Drafts might not have full location stored yet
      specialty: '',
      aiScore: 0,
      reason: '',
      type: 'retailer',
      status: 'new'
    };
    
    // Create a pseudo template from draft data
    const pseudoTemplate: CommunicationTemplate = {
      id: -1,
      name: 'Saved Draft',
      subject: draft.subject,
      content: draft.content,
      type: 'introduction',
      language: 'english'
    };
    
    setSelectedContact(pseudoContact);
    setSelectedTemplate(pseudoTemplate);
    setMessageSubject(draft.subject);
    setMessageContent(draft.content);
    setActiveDraftId(draft._id);
    setMessageStatus('idle');
    setActiveTab('communication');
  };

  const renderDiscovery = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-800">AI Contact Discovery</h3>
        <button 
          onClick={discoverContacts}
          disabled={loading}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
        >
          {loading ? 'Searching...' : 'Find New Contacts'}
        </button>
      </div>

      {/* Search and Filters */}
      <div className="bg-gray-50 rounded-lg p-4">
        <div className="grid md:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-3 text-gray-400" />
            <input
              type="text"
              placeholder="Search contacts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          
          <select
            value={selectedRegion}
            onChange={(e) => setSelectedRegion(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="all">All Regions</option>
            {[
              'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 
              'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 
              'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 
              'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 
              'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'
            ].map(state => (
              <option key={state} value={state}>{state}</option>
            ))}
          </select>
          
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="all">All Types</option>
            <option value="retailer">Retailers</option>
            <option value="wholesaler">Wholesalers</option>
            <option value="distributor">Distributors</option>
            <option value="wedding-planner">Wedding Planners</option>
            <option value="influencer">Influencers</option>
          </select>
          
          <select
            value={selectedProduct}
            onChange={(e) => setSelectedProduct(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="Dhokra Art">Dhokra Art</option>
            <option value="Banarasi Silk">Banarasi Silk</option>
            <option value="Madhubani Painting">Madhubani Painting</option>
            <option value="Terracotta">Terracotta</option>
            <option value="Leather Goods">Leather Goods</option>
          </select>
        </div>
      </div>

      {/* Contact Results */}
      <div className="grid gap-4">
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <span className="ml-2 text-gray-600">Finding relevant contacts...</span>
          </div>
        ) : filteredContacts.length > 0 ? (
          filteredContacts.map((contact: Contact) => (
            <div key={contact.id} className="bg-white rounded-lg border border-gray-200 p-6 hover:shadow-lg transition-shadow">
              <div className="flex items-start justify-between">
                <div className="flex items-start space-x-4">
                  <div className="text-3xl">{getTypeIcon(contact.type)}</div>
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      <h4 className="text-xl font-semibold text-gray-800">{contact.name}</h4>
                      <span className={`px-2 py-1 text-xs font-medium rounded-full border ${getStatusColor(contact.status)}`}>
                        {contact.status.replace('-', ' ')}
                      </span>
                    </div>
                    
                    <p className="text-gray-600 mb-2">Owner: {contact.owner}</p>
                    
                    <div className="grid md:grid-cols-2 gap-4 mb-4">
                      <div className="space-y-2 text-sm">
                        <p className="flex items-center text-gray-600">
                          <MapPin className="w-4 h-4 mr-2" />
                          {contact.location}
                        </p>
                        <p className="flex items-center text-gray-600">
                          <Phone className="w-4 h-4 mr-2" />
                          {contact.phone}
                        </p>
                        {contact.email && (
                          <p className="flex items-center text-gray-600">
                            <Mail className="w-4 h-4 mr-2" />
                            {contact.email}
                          </p>
                        )}
                      </div>
                      
                      <div className="space-y-2 text-sm">
                        <p className="text-gray-600">
                          <span className="font-medium">Specialty:</span> {contact.specialty}
                        </p>
                        <p className="text-gray-600">
                          <span className="font-medium">Best Time:</span> {contact.bestTime}
                        </p>
                        <p className="text-gray-600">
                          <span className="font-medium">Languages:</span> {contact.language}
                        </p>
                      </div>
                    </div>
                    
                    <div className="bg-blue-50 rounded-lg p-3 mb-4">
                      <div className="flex items-center space-x-2 mb-2">
                        <Star className="w-4 h-4 text-blue-600" />
                        <span className="font-medium text-blue-800">AI Match Score: {contact.aiScore}%</span>
                      </div>
                      <p className="text-blue-700 text-sm">{contact.reason}</p>
                    </div>
                    
                    <div className="bg-gray-50 rounded-lg p-3 mb-4">
                      <p className="text-sm text-gray-700">
                        <span className="font-medium">Recommended Approach:</span> {contact.approach}
                      </p>
                    </div>
                  </div>
                </div>
                
                <div className="text-right">
                  <div className="flex items-center justify-end space-x-1 mb-2">
                    <Star className="w-4 h-4 text-yellow-500" />
                    <span className="font-semibold text-lg">{contact.compatibility}%</span>
                  </div>
                  <p className="text-xs text-gray-500">Compatibility</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-3 mt-4 pt-4 border-t border-gray-200">
                <button 
                  onClick={() => {
                    const template = selectedTemplate || (templates.length > 0 ? templates[0] : null);
                    if (template) initiateMessage(contact, template);
                  }}
                  className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Send Message</span>
                </button>
                
                <button className="flex items-center space-x-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
                  <Phone className="w-4 h-4" />
                  <span>Call Now</span>
                </button>
                
                <button className="flex items-center space-x-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
                  <ExternalLink className="w-4 h-4" />
                  <span>View Details</span>
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="bg-gray-50 rounded-lg p-12 text-center">
            <Search className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h4 className="text-lg font-semibold text-gray-800 mb-2">No Contacts Found</h4>
            <p className="text-gray-600 mb-6">
              We couldn't find any contacts in {selectedRegion === 'all' ? 'any region' : selectedRegion} for {selectedProduct}.
              Try clicking "Find New Contacts" to discover fresh leads.
            </p>
            <button 
              onClick={discoverContacts}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Find New Contacts
            </button>
          </div>
        )}
      </div>
    </div>
  );

  const renderContacts = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-800">My Network</h3>
        <div className="flex items-center space-x-2">
          <span className="text-sm text-gray-600">Total Contacts: {contacts.length}</span>
          <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
            Export Contacts
          </button>
        </div>
      </div>

      {/* Status Summary */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {[
          { status: 'new', count: contacts.filter((c: Contact) => c.status === 'new').length, label: 'New Leads', color: 'blue' },
          { status: 'contacted', count: contacts.filter((c: Contact) => c.status === 'contacted').length, label: 'Contacted', color: 'yellow' },
          { status: 'responded', count: contacts.filter((c: Contact) => c.status === 'responded').length, label: 'Responded', color: 'green' },
          { status: 'meeting-scheduled', count: contacts.filter((c: Contact) => c.status === 'meeting-scheduled').length, label: 'Meetings', color: 'purple' },
          { status: 'partner', count: contacts.filter((c: Contact) => c.status === 'partner').length, label: 'Partners', color: 'emerald' }
        ].map((item: any) => (
          <div key={item.status} className={`bg-${item.color}-50 rounded-lg p-4 border border-${item.color}-200`}>
            <p className={`text-2xl font-bold text-${item.color}-600`}>{item.count}</p>
            <p className={`text-sm text-${item.color}-700`}>{item.label}</p>
          </div>
        ))}
      </div>

      {/* Contact Management Table */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h4 className="font-semibold text-gray-800">Contact Management</h4>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Contact</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Score</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredContacts.map((contact: Contact) => (
                <tr key={contact.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div>
                      <p className="font-medium text-gray-800">{contact.name}</p>
                      <p className="text-sm text-gray-600">{contact.owner}</p>
                      <p className="text-sm text-gray-500">{contact.location}</p>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center">
                      <span className="mr-2">{getTypeIcon(contact.type)}</span>
                      <span className="capitalize">{contact.type.replace('-', ' ')}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <select
                      value={contact.status}
                      onChange={(e) => updateContactStatus(contact.id, e.target.value as Contact['status'])}
                      className={`px-2 py-1 text-xs rounded-full border ${getStatusColor(contact.status)}`}
                    >
                      <option value="new">New</option>
                      <option value="contacted">Contacted</option>
                      <option value="responded">Responded</option>
                      <option value="meeting-scheduled">Meeting Scheduled</option>
                      <option value="partner">Partner</option>
                    </select>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center">
                      <Star className="w-4 h-4 text-yellow-500 mr-1" />
                      <span className="font-medium">{contact.aiScore}%</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2">
                      <button 
                        onClick={() => {
                          const template = selectedTemplate || (templates.length > 0 ? templates[0] : null);
                          if (template) initiateMessage(contact, template);
                        }}
                        className="text-blue-600 hover:text-blue-800"
                      >
                        <MessageSquare className="w-4 h-4" />
                      </button>
                      <button className="text-green-600 hover:text-green-800">
                        <Phone className="w-4 h-4" />
                      </button>
                      <button className="text-gray-600 hover:text-gray-800">
                        <ExternalLink className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const renderTemplates = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-800">Communication Templates</h3>
        <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
          Create New Template
        </button>
      </div>

      <div className="grid gap-6">
        {templates.map((template: CommunicationTemplate) => (
          <div key={template.id} className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h4 className="text-lg font-semibold text-gray-800 mb-1">{template.name}</h4>
                <p className="text-sm text-gray-600 mb-2">Subject: {template.subject}</p>
                <div className="flex items-center space-x-2">
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                    template.type === 'introduction' ? 'bg-blue-100 text-blue-800' :
                    template.type === 'follow-up' ? 'bg-yellow-100 text-yellow-800' :
                    template.type === 'partnership' ? 'bg-green-100 text-green-800' :
                    'bg-purple-100 text-purple-800'
                  }`}>
                    {template.type.replace('-', ' ')}
                  </span>
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                    template.language === 'english' ? 'bg-gray-100 text-gray-800' :
                    template.language === 'hindi' ? 'bg-orange-100 text-orange-800' :
                    'bg-green-100 text-green-800'
                  }`}>
                    {template.language}
                  </span>
                </div>
              </div>
              
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => {
                    if (selectedContact) {
                      initiateMessage(selectedContact, template);
                    } else if (contacts.length > 0) {
                      initiateMessage(contacts[0], template);
                    } else {
                      setSelectedTemplate(template);
                      setActiveTab('discovery');
                      alert('Please discover and select a contact first.');
                    }
                  }}
                  className="px-3 py-1 text-sm border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Use Template
                </button>
                <button className="px-3 py-1 text-sm border border-gray-300 rounded-lg hover:bg-gray-50">
                  Edit
                </button>
              </div>
            </div>
            
            <div className="bg-gray-50 rounded-lg p-4 max-h-48 overflow-y-auto">
              <pre className="text-sm text-gray-700 whitespace-pre-wrap font-sans">
                {template.content}
              </pre>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderCommunication = () => (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold text-gray-800">Send Message</h3>
      
      {selectedContact && selectedTemplate ? (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          {messageStatus === 'sent' || messageStatus === 'draft' ? (
            <div className="text-center py-12">
              <div className={`w-16 h-16 ${messageStatus === 'sent' ? 'bg-green-100 text-green-600' : 'bg-yellow-100 text-yellow-600'} rounded-full flex items-center justify-center mx-auto mb-4`}>
                {messageStatus === 'sent' ? <Send className="w-8 h-8" /> : <MessageSquare className="w-8 h-8" />}
              </div>
              <h4 className="text-2xl font-bold text-gray-800 mb-2">
                {messageStatus === 'sent' ? 'Message Sent!' : 'Draft Saved!'}
              </h4>
              <p className="text-gray-600 mb-6">
                Your {messageStatus === 'sent' ? 'message' : 'draft'} for <span className="font-semibold text-gray-800">{selectedContact.owner}</span> at <span className="font-semibold text-gray-800">{selectedContact.name}</span> has been stored successfully.
              </p>
              <button 
                onClick={() => {
                  setMessageStatus('idle');
                  setSelectedContact(null);
                  setSelectedTemplate(null);
                  setActiveTab(messageStatus === 'sent' ? 'contacts' : 'templates');
                }}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                {messageStatus === 'sent' ? 'Back to Network' : 'Back to Templates'}
              </button>
            </div>
          ) : messageStatus === 'sending' ? (
            <div className="text-center py-12">
              <div className="animate-spin w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-4"></div>
              <h4 className="text-xl font-semibold text-gray-800">Sending Message...</h4>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h4 className="text-lg font-semibold text-gray-800">
                    Message to {selectedContact.owner} ({selectedContact.name})
                  </h4>
                  <p className="text-sm text-gray-600">Using template: {selectedTemplate.name}</p>
                </div>
                <button
                  onClick={() => { setSelectedContact(null); setSelectedTemplate(null); setMessageStatus('idle'); }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ✕
                </button>
              </div>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">To:</label>
                  <input
                    type="email"
                    value={selectedContact.email || selectedContact.phone}
                    readOnly
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Subject:</label>
                  <input
                    type="text"
                    value={messageSubject}
                    onChange={(e) => setMessageSubject(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Message:</label>
                  <textarea
                    rows={12}
                    value={messageContent}
                    onChange={(e) => setMessageContent(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                
                <div className="flex items-center space-x-4">
                  <button
                    onClick={() => sendMessage(selectedContact, selectedTemplate)}
                    className="flex items-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    {isSaving ? 'Sending...' : 'Send Message'}
                  </button>
                  
                  <button 
                    onClick={() => saveDraft(selectedContact, selectedTemplate)}
                    className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                  >
                    {isSaving ? 'Saving...' : 'Save as Draft'}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="bg-gray-50 rounded-lg p-8 text-center border-2 border-dashed border-gray-200">
            <MessageSquare className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h4 className="text-lg font-semibold text-gray-800 mb-2">Ready to Connect</h4>
            <p className="text-gray-600 mb-6">
              Select a contact from the Discovery or Contacts tab, then choose a template to start communicating.
            </p>
            <div className="flex items-center justify-center space-x-4">
              <button
                onClick={() => setActiveTab('discovery')}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-sm font-medium"
              >
                Find Contacts
              </button>
              <button
                onClick={() => setActiveTab('templates')}
                className="px-6 py-2 border border-gray-300 bg-white text-gray-700 rounded-lg hover:bg-gray-50 transition-colors shadow-sm font-medium"
              >
                View Templates
              </button>
            </div>
          </div>

          {drafts.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-gray-800 flex items-center space-x-2">
                  <Clock className="w-5 h-5 text-blue-600" />
                  <span>Resume Saved Drafts ({drafts.length})</span>
                </h4>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                {drafts.map((draft: any) => (
                  <div key={draft._id} className="bg-white rounded-xl border border-gray-200 p-5 hover:border-blue-400 hover:shadow-md transition-all group relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-1 h-full bg-blue-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2 mb-1">
                          <span className="font-bold text-gray-900 truncate">{draft.contactName}</span>
                          <span className="text-gray-400 text-xs">@</span>
                          <span className="text-gray-600 text-sm truncate font-medium">{draft.businessName}</span>
                        </div>
                        <p className="text-sm font-semibold text-blue-600 mb-2 truncate">{draft.subject}</p>
                        <p className="text-sm text-gray-600 line-clamp-2 leading-relaxed mb-3">
                          {draft.content}
                        </p>
                        <div className="flex items-center text-xs text-gray-400 space-x-3">
                          <span className="flex items-center">
                            <Clock className="w-3 h-3 mr-1" />
                            {new Date(draft.createdAt).toLocaleDateString()}
                          </span>
                          <span className="flex items-center">
                            <Phone className="w-3 h-3 mr-1" />
                            {draft.phone}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="mt-4 flex items-center justify-end border-t border-gray-50 pt-3">
                      <button 
                        onClick={() => resumeDraft(draft)}
                        className="flex items-center space-x-2 px-4 py-2 text-sm bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-600 hover:text-white font-bold transition-all"
                      >
                        <span>Continue Writing</span>
                        <Send className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Smart Networking</h2>
        <p className="text-gray-600">AI-powered contact discovery and relationship management</p>
      </div>

      {/* Tab Navigation */}
      <div className="flex space-x-1 bg-gray-100 rounded-lg p-1 mb-6">
        {[
          { key: 'discovery', label: 'Contact Discovery', icon: Search },
          { key: 'contacts', label: 'My Network', icon: Users },
          { key: 'templates', label: 'Templates', icon: MessageSquare },
          { key: 'communication', label: 'Send Messages', icon: Send }
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => {
              setActiveTab(tab.key as any);
              setMessageStatus('idle');
            }}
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
        {activeTab === 'discovery' && renderDiscovery()}
        {activeTab === 'contacts' && renderContacts()}
        {activeTab === 'templates' && renderTemplates()}
        {activeTab === 'communication' && renderCommunication()}
      </div>
    </div>
  );
};

export default SmartNetworking;