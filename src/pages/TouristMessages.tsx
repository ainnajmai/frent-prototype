import { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { PageBanner } from "@/components/PageBanner";
import { TouristNavbar } from "@/components/TouristNavbar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Send, Calendar, Clock, MessageCircle, Lock } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useConversations, useMessages, useUserBookings, canSendMessage, BookingInfo } from "@/hooks/useMessages";
import { useProfileById } from "@/hooks/useProfile";
import { format } from "date-fns";

// Helper to format time to HH:MM AM/PM
const formatTimeDisplay = (time: string) => {
  if (!time) return "";
  const parts = time.split(":");
  if (parts.length >= 2) {
    const hours = parseInt(parts[0], 10);
    const minutes = parts[1];
    const ampm = hours >= 12 ? "PM" : "AM";
    const displayHours = hours % 12 || 12;
    return `${displayHours}:${minutes} ${ampm}`;
  }
  return time;
};

interface GroupedConversation {
  odUserId: string;
  userName: string;
  userAvatar: string | null;
  bookings: BookingInfo[];
  lastMessage: string;
  lastMessageTime: string;
  unread: boolean;
}

const TouristMessages = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, logout } = useAuth();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const { conversations, isLoading: loadingConversations } = useConversations();
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null);
  const { messages, sendMessage, isSending } = useMessages(selectedUserId);
  const { data: userBookings = [] } = useUserBookings(selectedUserId);
  const [newMessage, setNewMessage] = useState("");

  // Get user profile for direct chat (when no existing conversation)
  const { data: directChatProfile } = useProfileById(selectedUserId || undefined);

  // Group conversations by user and collect all their bookings
  const groupedConversations = useMemo(() => {
    const userMap = new Map<string, GroupedConversation>();
    
    for (const conv of conversations) {
      if (!userMap.has(conv.otherUserId)) {
        userMap.set(conv.otherUserId, {
          odUserId: conv.otherUserId,
          userName: conv.otherUserName,
          userAvatar: conv.otherUserAvatar,
          bookings: [],
          lastMessage: conv.lastMessage,
          lastMessageTime: conv.lastMessageTime,
          unread: conv.unread,
        });
      }
      
      const existing = userMap.get(conv.otherUserId)!;
      if (conv.booking && !existing.bookings.find(b => b.id === conv.booking?.id)) {
        existing.bookings.push(conv.booking);
      }
      
      // Update with latest message info
      if (new Date(conv.lastMessageTime) > new Date(existing.lastMessageTime)) {
        existing.lastMessage = conv.lastMessage;
        existing.lastMessageTime = conv.lastMessageTime;
        existing.unread = existing.unread || conv.unread;
      }
    }
    
    return Array.from(userMap.values());
  }, [conversations]);

  const selectedGrouped = groupedConversations.find(g => g.odUserId === selectedUserId);
  
  // Get selected booking info
  const selectedBooking = useMemo(() => {
    if (!selectedBookingId) return userBookings[0];
    return userBookings.find(b => b.id === selectedBookingId) || userBookings[0];
  }, [selectedBookingId, userBookings]);

  // Check if messaging is allowed
  const messagingAllowed = canSendMessage(selectedBooking);

  // Group messages by booking for display - include all bookings even without messages
  const bookingsWithMessages = useMemo(() => {
    const messageMap = new Map<string, typeof messages>();
    
    // Initialize with all bookings
    for (const booking of userBookings) {
      messageMap.set(booking.id, []);
    }
    
    // Add messages to their respective bookings
    for (const msg of messages) {
      const bookingId = (msg as any).booking_id || 'general';
      if (!messageMap.has(bookingId)) {
        messageMap.set(bookingId, []);
      }
      messageMap.get(bookingId)!.push(msg);
    }
    
    // Sort bookings by date (most recent first)
    const sortedBookings = [...userBookings].sort((a, b) => 
      new Date(b.booking_date).getTime() - new Date(a.booking_date).getTime()
    );
    
    return sortedBookings.map(booking => ({
      booking,
      messages: messageMap.get(booking.id) || []
    }));
  }, [messages, userBookings]);

  // Check URL param for direct user chat
  useEffect(() => {
    const userIdParam = searchParams.get("userId");
    if (userIdParam) {
      setSelectedUserId(userIdParam);
    } else if (groupedConversations.length > 0 && !selectedUserId) {
      setSelectedUserId(groupedConversations[0].odUserId);
    }
  }, [searchParams, groupedConversations, selectedUserId]);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const handleSendMessage = () => {
    if (!newMessage.trim() || !selectedUserId || !messagingAllowed) return;
    sendMessage({ content: newMessage.trim(), bookingId: selectedBookingId || selectedBooking?.id });
    setNewMessage("");
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "confirmed":
      case "ongoing":
        return "bg-nature/20 text-nature";
      case "pending":
        return "bg-yellow-500/20 text-yellow-600";
      case "completed":
        return "bg-muted text-muted-foreground";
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
    if (selectedGrouped) {
      return {
        name: selectedGrouped.userName,
        avatar: selectedGrouped.userAvatar,
      };
    }
    if (directChatProfile) {
      return {
        name: directChatProfile.full_name || "User",
        avatar: directChatProfile.avatar_url,
      };
    }
    return null;
  };

  const selectedUserInfo = getSelectedUserInfo();

  // Get booking info for a message
  const getBookingForMessage = (bookingId: string | null) => {
    if (!bookingId) return null;
    return userBookings.find(b => b.id === bookingId);
  };

  if (loadingConversations) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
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
    <div className="min-h-screen bg-background flex flex-col">
      <PageBanner showLogo={false}>
        <div className="flex items-center justify-between w-full">
          <span>Messages</span>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button
              onClick={handleLogout}
              className="text-sm font-medium text-primary-foreground hover:text-primary-foreground/80 transition-colors underline"
            >
              Logout
            </button>
          </div>
        </div>
      </PageBanner>

      <TouristNavbar />

      <div className="container mx-auto px-6 py-6 flex-1">
        {groupedConversations.length === 0 && !hasSelectedUser ? (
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
            <Card className="shadow-card lg:col-span-1">
              <CardContent className="p-0">
                <div className="p-4 border-b border-border">
                  <h3 className="font-semibold text-foreground">Conversations</h3>
                </div>
                <ScrollArea className="h-[calc(100vh-360px)]">
                  {groupedConversations.map((conv) => (
                    <div
                      key={conv.odUserId}
                      onClick={() => {
                        setSelectedUserId(conv.odUserId);
                        setSelectedBookingId(null);
                      }}
                      className={`p-4 border-b border-border cursor-pointer hover:bg-muted/50 transition-colors ${
                        selectedUserId === conv.odUserId ? "bg-foreground/10 dark:bg-foreground/10" : ""
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <Avatar className="w-12 h-12">
                            <AvatarImage src={conv.userAvatar || undefined} />
                            <AvatarFallback className="bg-secondary">
                              {conv.userName.charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                          {conv.unread && (
                            <span className="absolute top-0 right-0 w-3 h-3 bg-nature rounded-full" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <p className="font-medium text-foreground truncate">{conv.userName}</p>
                            <span className="text-xs text-muted-foreground">
                              {formatLastMessageTime(conv.lastMessageTime)}
                            </span>
                          </div>
                          <p className="text-sm text-muted-foreground truncate">{conv.lastMessage}</p>
                          {conv.bookings.length > 0 && (
                            <div className="flex items-center gap-1 mt-1">
                              <Badge variant="outline" className="text-xs py-0">
                                {conv.bookings.length} booking{conv.bookings.length > 1 ? "s" : ""}
                              </Badge>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                  {groupedConversations.length === 0 && hasSelectedUser && (
                    <div className="p-4 text-center text-muted-foreground text-sm">
                      Start a new conversation
                    </div>
                  )}
                </ScrollArea>
              </CardContent>
            </Card>

            {/* Chat Area */}
            <Card className="shadow-card lg:col-span-2 flex flex-col">
              {hasSelectedUser ? (
                <>
                  {/* Chat Header with User Info */}
                  <div className="p-4 border-b border-border">
                    <div className="flex items-center gap-3 mb-3">
                      <Avatar className="w-10 h-10">
                        <AvatarImage src={selectedUserInfo.avatar || undefined} />
                        <AvatarFallback className="bg-secondary">
                          {selectedUserInfo.name.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-semibold text-foreground">{selectedUserInfo.name}</p>
                        <p className="text-xs text-muted-foreground">Local Buddy</p>
                      </div>
                    </div>

                    {/* Bookings Summary - Grouped by Service */}
                    {userBookings.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Your Bookings</p>
                        <div className="flex flex-wrap gap-2">
                          {userBookings.map((booking) => (
                            <button
                              key={booking.id}
                              onClick={() => setSelectedBookingId(booking.id)}
                              className={`text-left p-3 rounded-lg border transition-all ${
                                selectedBookingId === booking.id || (!selectedBookingId && booking.id === userBookings[0]?.id)
                                  ? "border-primary bg-primary/5"
                                  : "border-border bg-muted/30 hover:border-primary/50"
                              }`}
                            >
                              <p className="font-medium text-sm text-foreground">{booking.experience_name}</p>
                              <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                                <span className="flex items-center gap-1">
                                  <Calendar className="w-3 h-3" />
                                  {format(new Date(booking.booking_date), "MMM d")}
                                </span>
                                <span className="flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  {formatTimeDisplay(booking.start_time)}
                                </span>
                                <Badge 
                                  variant={booking.status === "ongoing" ? "default" : "secondary"}
                                  className={`text-xs py-0 ${getStatusColor(booking.status)}`}
                                >
                                  {booking.status}
                                </Badge>
                              </div>
                              <p className="text-sm font-semibold text-nature mt-1">RM {booking.total_price}</p>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Messages - Grouped by Trip */}
                  <ScrollArea className="flex-1 p-4">
                    <div className="space-y-2">
                      {bookingsWithMessages.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground">
                          <p>No messages yet. Start the conversation!</p>
                        </div>
                      ) : (
                        <>
                          {bookingsWithMessages.map(({ booking, messages: msgs }) => (
                            <div key={booking.id}>
                              {/* Trip separator - always shown */}
                              <div className="flex items-center gap-2 my-4">
                                <Separator className="flex-1" />
                                <div className="px-4 py-2 bg-muted rounded-lg text-xs text-muted-foreground flex items-center gap-2 flex-shrink-0">
                                  <span className="font-semibold text-foreground">{booking.experience_name}</span>
                                  <span>•</span>
                                  <Calendar className="w-3 h-3" />
                                  <span>{format(new Date(booking.booking_date), "MMM d, yyyy")}</span>
                                  <span>•</span>
                                  <Clock className="w-3 h-3" />
                                  <span>{formatTimeDisplay(booking.start_time)}</span>
                                  <Badge 
                                    variant="secondary"
                                    className={`text-xs py-0 ml-1 ${getStatusColor(booking.status)}`}
                                  >
                                    {booking.status}
                                  </Badge>
                                </div>
                                <Separator className="flex-1" />
                              </div>
                              
                              {/* Messages for this trip */}
                              {msgs.length === 0 ? (
                                <div className="text-center py-4 text-muted-foreground text-sm">
                                  No messages for this trip yet
                                </div>
                              ) : (
                                msgs.map((message) => (
                                  <div
                                    key={message.id}
                                    className={`flex ${message.sender_id === user?.id ? "justify-end" : "justify-start"} mb-3`}
                                  >
                                    <div
                                      className={`max-w-[70%] rounded-2xl px-4 py-2 ${
                                        message.sender_id === user?.id
                                          ? "bg-primary text-primary-foreground"
                                          : "bg-muted text-foreground"
                                      }`}
                                    >
                                      <p className="text-sm">{message.content}</p>
                                      <p
                                        className={`text-xs mt-1 ${
                                          message.sender_id === user?.id ? "text-primary-foreground/70" : "text-muted-foreground"
                                        }`}
                                      >
                                        {formatMessageTime(message.created_at)}
                                      </p>
                                    </div>
                                  </div>
                                ))
                              )}
                            </div>
                          ))}
                        </>
                      )}
                      <div ref={messagesEndRef} />
                    </div>
                  </ScrollArea>

                  {/* Message Input */}
                  <div className="p-4 border-t border-border">
                    {messagingAllowed ? (
                      <div className="flex gap-3">
                        <Input
                          placeholder="Type a message..."
                          value={newMessage}
                          onChange={(e) => setNewMessage(e.target.value)}
                          onKeyPress={(e) => e.key === "Enter" && handleSendMessage()}
                          className="flex-1"
                          disabled={isSending}
                        />
                        <Button onClick={handleSendMessage} size="icon" disabled={isSending || !newMessage.trim()}>
                          <Send className="w-5 h-5" />
                        </Button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-center gap-2 py-2 text-muted-foreground">
                        <Lock className="w-4 h-4" />
                        <span className="text-sm">
                          Messaging is only available for ongoing trips and up to 12 hours after completion.
                        </span>
                      </div>
                    )}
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