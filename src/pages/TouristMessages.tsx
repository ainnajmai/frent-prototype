import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageBanner } from "@/components/PageBanner";
import { TouristNavbar } from "@/components/TouristNavbar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { LogOut, Send, Calendar, Clock, MapPin } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import guideProfile from "@/assets/guide-profile.jpg";

interface Message {
  id: number;
  sender: "tourist" | "buddy";
  text: string;
  time: string;
}

interface Conversation {
  id: number;
  buddyName: string;
  buddyAvatar: string;
  lastMessage: string;
  time: string;
  unread: boolean;
  booking: {
    experience: string;
    date: string;
    time: string;
    location: string;
    totalPrice: number;
    status: "ongoing" | "confirmed";
  };
}

// Only show conversations for confirmed/ongoing bookings
const mockConversations: Conversation[] = [
  {
    id: 1,
    buddyName: "Marcus Tan",
    buddyAvatar: guideProfile,
    lastMessage: "Looking forward to our photography session!",
    time: "10:30 AM",
    unread: true,
    booking: {
      experience: "Hidden Photography Spots",
      date: "Dec 15, 2025",
      time: "9:00 AM",
      location: "Tanjung Aru Beach",
      totalPrice: 310,
      status: "confirmed",
    },
  },
  {
    id: 2,
    buddyName: "David Wong",
    buddyAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150",
    lastMessage: "The weather looks perfect for island hopping!",
    time: "Yesterday",
    unread: false,
    booking: {
      experience: "Island Hopping Adventure",
      date: "Dec 18, 2025",
      time: "8:00 AM",
      location: "Jesselton Point",
      totalPrice: 450,
      status: "ongoing",
    },
  },
];

const initialMessagesMap: Record<number, Message[]> = {
  1: [
    { id: 1, sender: "buddy", text: "Hi Sarah! Excited for our photography session. Any specific shots you'd like?", time: "10:15 AM" },
    { id: 2, sender: "tourist", text: "Hi Marcus! I'd love some sunset shots at the beach.", time: "10:20 AM" },
    { id: 3, sender: "buddy", text: "Looking forward to our photography session!", time: "10:30 AM" },
  ],
  2: [
    { id: 1, sender: "buddy", text: "Hi there! Have you been snorkeling before?", time: "Yesterday" },
    { id: 2, sender: "tourist", text: "A few times! I'm really looking forward to seeing the marine life.", time: "Yesterday" },
    { id: 3, sender: "buddy", text: "The weather looks perfect for island hopping!", time: "Yesterday" },
  ],
};

const mockReplies = [
  "Great! I'll prepare everything for our trip.",
  "Sounds wonderful! Can't wait to show you around.",
  "Perfect! Any other questions before we meet?",
  "Noted! I'll make sure to include that.",
  "Looking forward to it! See you soon!",
];

const TouristMessages = () => {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [selectedConversation, setSelectedConversation] = useState<Conversation>(mockConversations[0]);
  const [messagesMap, setMessagesMap] = useState<Record<number, Message[]>>(initialMessagesMap);
  const [newMessage, setNewMessage] = useState("");

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const handleSendMessage = () => {
    if (!newMessage.trim()) return;

    const currentMessages = messagesMap[selectedConversation.id] || [];
    const newId = currentMessages.length + 1;
    const now = new Date();
    const timeString = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    const updatedMessages: Message[] = [
      ...currentMessages,
      { id: newId, sender: "tourist", text: newMessage, time: timeString },
    ];

    setMessagesMap({
      ...messagesMap,
      [selectedConversation.id]: updatedMessages,
    });
    setNewMessage("");

    // Simulate buddy reply
    setTimeout(() => {
      const replyText = mockReplies[Math.floor(Math.random() * mockReplies.length)];
      const replyTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      
      setMessagesMap((prev) => ({
        ...prev,
        [selectedConversation.id]: [
          ...(prev[selectedConversation.id] || []),
          { id: (prev[selectedConversation.id]?.length || 0) + 1, sender: "buddy", text: replyText, time: replyTime },
        ],
      }));
    }, 1500);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "confirmed": return "bg-nature/20 text-nature";
      case "ongoing": return "bg-nature/20 text-nature";
      default: return "bg-secondary text-secondary-foreground";
    }
  };

  const currentMessages = messagesMap[selectedConversation.id] || [];

  return (
    <div className="min-h-screen bg-background">
      <PageBanner>
        <div className="flex items-center justify-between w-full">
          <span>Messages</span>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              className="text-primary-foreground hover:bg-primary-foreground/20"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </PageBanner>

      <TouristNavbar />

      <div className="container mx-auto px-6 py-6">
        {mockConversations.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <p className="mb-4">No active conversations</p>
            <p className="text-sm">Messages will appear here once you have confirmed bookings with buddies.</p>
            <Button variant="outline" className="mt-4" onClick={() => navigate("/")}>
              Explore Tours
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-280px)]">
            {/* Conversations List */}
            <Card className="shadow-card overflow-hidden">
              <CardContent className="p-0">
                <div className="p-4 border-b border-border">
                  <h3 className="font-semibold text-foreground">Active Bookings</h3>
                  <p className="text-xs text-muted-foreground mt-1">Messages for confirmed bookings only</p>
                </div>
                <div className="divide-y divide-border">
                  {mockConversations.map((conversation) => (
                    <button
                      key={conversation.id}
                      onClick={() => setSelectedConversation(conversation)}
                      className={`w-full p-4 text-left hover:bg-muted/50 transition-colors ${
                        selectedConversation.id === conversation.id ? "bg-foreground/10" : ""
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <Avatar className="w-12 h-12">
                          <AvatarImage src={conversation.buddyAvatar} alt={conversation.buddyName} />
                          <AvatarFallback>{conversation.buddyName.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-foreground">{conversation.buddyName}</span>
                            <span className="text-xs text-muted-foreground">{conversation.time}</span>
                          </div>
                          <p className="text-sm text-muted-foreground truncate">{conversation.lastMessage}</p>
                          <Badge variant="secondary" className={`mt-1 text-xs ${getStatusColor(conversation.booking.status)}`}>
                            {conversation.booking.status === "ongoing" ? "Ongoing" : "Confirmed"}
                          </Badge>
                        </div>
                        {conversation.unread && (
                          <div className="w-2 h-2 rounded-full bg-nature flex-shrink-0 mt-2" />
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Chat Area */}
            <Card className="shadow-card lg:col-span-2 flex flex-col overflow-hidden">
              {/* Buddy Info & Booking Details */}
              <div className="p-4 border-b border-border">
                <div className="flex items-start gap-4">
                  <Avatar className="w-12 h-12">
                    <AvatarImage src={selectedConversation.buddyAvatar} alt={selectedConversation.buddyName} />
                    <AvatarFallback>{selectedConversation.buddyName.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <h3 className="font-heading font-semibold text-foreground">{selectedConversation.buddyName}</h3>
                    <p className="text-sm text-nature font-medium">{selectedConversation.booking.experience}</p>
                    <div className="flex flex-wrap gap-3 mt-2 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        {selectedConversation.booking.date}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        {selectedConversation.booking.time}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-4 h-4" />
                        {selectedConversation.booking.location}
                      </span>
                    </div>
                    <p className="text-nature font-semibold mt-1">RM {selectedConversation.booking.totalPrice}</p>
                  </div>
                </div>
              </div>

              {/* Messages */}
              <CardContent className="flex-1 overflow-y-auto p-4 space-y-4">
                {currentMessages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${message.sender === "tourist" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[80%] rounded-2xl px-4 py-2 ${
                        message.sender === "tourist"
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-foreground"
                      }`}
                    >
                      <p>{message.text}</p>
                      <p className={`text-xs mt-1 ${message.sender === "tourist" ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                        {message.time}
                      </p>
                    </div>
                  </div>
                ))}
              </CardContent>

              {/* Input */}
              <div className="p-4 border-t border-border">
                <div className="flex gap-2">
                  <Input
                    placeholder="Type a message..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
                    className="flex-1"
                  />
                  <Button onClick={handleSendMessage} size="icon">
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};

export default TouristMessages;
