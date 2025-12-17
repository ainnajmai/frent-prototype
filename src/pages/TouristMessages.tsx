import { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { PageBanner } from "@/components/PageBanner";
import { TouristNavbar } from "@/components/TouristNavbar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { LogOut, Send, Calendar, Clock, MessageCircle } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useConversations, useMessages } from "@/hooks/useMessages";
import { useProfileById } from "@/hooks/useProfile";
import { format } from "date-fns";

const TouristMessages = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, logout } = useAuth();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const { conversations, isLoading: loadingConversations } = useConversations();
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const { messages, sendMessage, isSending } = useMessages(selectedUserId);
  const [newMessage, setNewMessage] = useState("");

  // Get user profile for direct chat (when no existing conversation)
  const { data: directChatProfile } = useProfileById(selectedUserId || undefined);

  const selectedConversation = conversations.find(c => c.otherUserId === selectedUserId);

  // Check URL param for direct user chat
  useEffect(() => {
    const userIdParam = searchParams.get("userId");
    if (userIdParam) {
      setSelectedUserId(userIdParam);
    } else if (conversations.length > 0 && !selectedUserId) {
      setSelectedUserId(conversations[0].otherUserId);
    }
  }, [searchParams, conversations, selectedUserId]);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const handleSendMessage = () => {
    if (!newMessage.trim() || !selectedUserId) return;
    sendMessage({ content: newMessage.trim(), bookingId: selectedConversation?.booking?.id });
    setNewMessage("");
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "confirmed":
      case "ongoing":
        return "bg-nature/20 text-nature";
      case "pending":
        return "bg-yellow-500/20 text-yellow-600";
      default:
        return "bg-secondary text-secondary-foreground";
    }
  };

  const formatMessageTime = (dateString: string) => {
    return format(new Date(dateString), "h:mm a");
  };

  const formatLastMessageTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return format(date, "h:mm a");
    if (diffDays === 1) return "Yesterday";
    return format(date, "MMM d");
  };

  // Get display info for selected user (from conversation or direct profile)
  const getSelectedUserInfo = () => {
    if (selectedConversation) {
      return {
        name: selectedConversation.otherUserName,
        avatar: selectedConversation.otherUserAvatar,
        booking: selectedConversation.booking,
      };
    }
    if (directChatProfile) {
      return {
        name: directChatProfile.full_name || "User",
        avatar: directChatProfile.avatar_url,
        booking: null,
      };
    }
    return null;
  };

  const selectedUserInfo = getSelectedUserInfo();

  if (loadingConversations) {
    return (
      <div className="min-h-screen bg-background">
        <PageBanner>
          <div className="flex items-center justify-between w-full">
            <span>Messages</span>
            <ThemeToggle />
          </div>
        </PageBanner>
        <TouristNavbar />
        <div className="container mx-auto px-6 py-12 text-center">
          <p className="text-muted-foreground">Loading messages...</p>
        </div>
      </div>
    );
  }

  // Show chat even if no conversations exist (for direct messaging)
  const hasSelectedUser = selectedUserId && selectedUserInfo;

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
        {conversations.length === 0 && !hasSelectedUser ? (
          <div className="text-center py-12 text-muted-foreground">
            <MessageCircle className="w-16 h-16 mx-auto mb-4 opacity-50" />
            <p className="mb-4 text-lg font-medium">No conversations yet</p>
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
                  <h3 className="font-semibold text-foreground">Conversations</h3>
                </div>
                <div className="divide-y divide-border overflow-y-auto max-h-[calc(100vh-380px)]">
                  {conversations.map((conversation) => (
                    <button
                      key={conversation.id}
                      onClick={() => setSelectedUserId(conversation.otherUserId)}
                      className={`w-full p-4 text-left hover:bg-muted/50 transition-colors ${
                        selectedUserId === conversation.otherUserId ? "bg-foreground/10" : ""
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <Avatar className="w-12 h-12">
                          <AvatarImage src={conversation.otherUserAvatar || undefined} alt={conversation.otherUserName} />
                          <AvatarFallback>{conversation.otherUserName.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-foreground">{conversation.otherUserName}</span>
                            <span className="text-xs text-muted-foreground">
                              {formatLastMessageTime(conversation.lastMessageTime)}
                            </span>
                          </div>
                          <p className="text-sm text-muted-foreground truncate">{conversation.lastMessage}</p>
                          {conversation.booking && (
                            <Badge variant="secondary" className={`mt-1 text-xs ${getStatusColor(conversation.booking.status)}`}>
                              {conversation.booking.status === "ongoing" ? "Ongoing" : "Confirmed"}
                            </Badge>
                          )}
                        </div>
                        {conversation.unread && (
                          <div className="w-2 h-2 rounded-full bg-nature flex-shrink-0 mt-2" />
                        )}
                      </div>
                    </button>
                  ))}
                  {conversations.length === 0 && hasSelectedUser && (
                    <div className="p-4 text-center text-muted-foreground text-sm">
                      Start a new conversation
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Chat Area */}
            <Card className="shadow-card lg:col-span-2 flex flex-col overflow-hidden">
              {hasSelectedUser ? (
                <>
                  {/* Buddy Info & Booking Details */}
                  <div className="p-4 border-b border-border">
                    <div className="flex items-start gap-4">
                      <Avatar className="w-12 h-12">
                        <AvatarImage src={selectedUserInfo.avatar || undefined} alt={selectedUserInfo.name} />
                        <AvatarFallback>{selectedUserInfo.name.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <h3 className="font-heading font-semibold text-foreground">{selectedUserInfo.name}</h3>
                        {selectedUserInfo.booking && (
                          <>
                            <p className="text-sm text-nature font-medium">{selectedUserInfo.booking.experience_name}</p>
                            <div className="flex flex-wrap gap-3 mt-2 text-sm text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <Calendar className="w-4 h-4" />
                                {format(new Date(selectedUserInfo.booking.booking_date), "MMM d, yyyy")}
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock className="w-4 h-4" />
                                {selectedUserInfo.booking.start_time} - {selectedUserInfo.booking.end_time}
                              </span>
                            </div>
                            <p className="text-nature font-semibold mt-1">RM {selectedUserInfo.booking.total_price}</p>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Messages */}
                  <CardContent className="flex-1 overflow-y-auto p-4 space-y-4">
                    {messages.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        <p>No messages yet. Start the conversation!</p>
                      </div>
                    ) : (
                      messages.map((message) => (
                        <div
                          key={message.id}
                          className={`flex ${message.sender_id === user?.id ? "justify-end" : "justify-start"}`}
                        >
                          <div
                            className={`max-w-[80%] rounded-2xl px-4 py-2 ${
                              message.sender_id === user?.id
                                ? "bg-primary text-primary-foreground"
                                : "bg-muted text-foreground"
                            }`}
                          >
                            <p>{message.content}</p>
                            <p className={`text-xs mt-1 ${message.sender_id === user?.id ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                              {formatMessageTime(message.created_at)}
                            </p>
                          </div>
                        </div>
                      ))
                    )}
                    <div ref={messagesEndRef} />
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
                        disabled={isSending}
                      />
                      <Button onClick={handleSendMessage} size="icon" disabled={isSending || !newMessage.trim()}>
                        <Send className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </>
              ) : (
                <CardContent className="flex-1 flex items-center justify-center">
                  <p className="text-muted-foreground">Select a conversation to start messaging</p>
                </CardContent>
              )}
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};

export default TouristMessages;
