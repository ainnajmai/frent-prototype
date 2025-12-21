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
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, Calendar, MessageCircle, Lock, LogOut, Flag, AlertTriangle } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useBookingChats, useBookingMessages, canSendChatMessage, BookingChatRoom } from "@/hooks/useBookingChats";
import { format } from "date-fns";
import ReportUserDialog from "@/components/ReportUserDialog";
import FlagMessageDialog from "@/components/FlagMessageDialog";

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

const TouristMessages = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, logout, loading: authLoading } = useAuth();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { chatRooms, isLoading: loadingChats } = useBookingChats();
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null);
  const { messages, sendMessage, isSending } = useBookingMessages(selectedBookingId);
  const [newMessage, setNewMessage] = useState("");
  const [reportDialogOpen, setReportDialogOpen] = useState(false);
  const [flagDialogOpen, setFlagDialogOpen] = useState(false);
  const [messageToFlag, setMessageToFlag] = useState<{ id: string; content: string; senderName: string } | null>(null);

  // Get selected chat room
  const selectedRoom = chatRooms.find(r => r.bookingId === selectedBookingId);

  // Check if messaging is allowed for selected booking
  const messagingAllowed = selectedRoom ? canSendChatMessage(selectedRoom.status, selectedRoom.completedAt) : false;

  // Check URL param for direct booking chat
  useEffect(() => {
    const bookingIdParam = searchParams.get("bookingId");
    if (bookingIdParam) {
      setSelectedBookingId(bookingIdParam);
    } else if (chatRooms.length > 0 && !selectedBookingId) {
      setSelectedBookingId(chatRooms[0].bookingId);
    }
  }, [searchParams, chatRooms, selectedBookingId]);

  // Scroll to bottom when messages change
  useEffect(() => {
    const timer = setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "instant" });
    }, 100);
    return () => clearTimeout(timer);
  }, [messages, selectedBookingId]);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const handleSendMessage = () => {
    if (!newMessage.trim() || !selectedRoom || !messagingAllowed) return;
    sendMessage({ content: newMessage.trim(), receiverId: selectedRoom.otherUserId });
    setNewMessage("");
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "ongoing":
        return "bg-nature/20 text-nature border-nature/30";
      case "pending":
        return "bg-yellow-500/20 text-yellow-600 border-yellow-500/30";
      case "completed":
        return "bg-muted text-muted-foreground border-muted";
      default:
        return "bg-secondary text-secondary-foreground border-secondary";
    }
  };

  const formatMessageTime = (dateString: string) => {
    return format(new Date(dateString), "h:mm a");
  };

  const formatLastMessageTime = (dateString: string | null) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return format(date, "h:mm a");
    if (diffDays === 1) return "Yesterday";
    return format(date, "MMM d");
  };

  const formatBookingDate = (dateString: string) => {
    return format(new Date(dateString), "MMM d, yyyy");
  };

  if (authLoading || loadingChats) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <PageBanner logoRedirectTo="/">
        <div className="flex items-center justify-between w-full">
          <span>Messages</span>
          <div className="flex items-center gap-2">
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

      <div className="container mx-auto px-6 py-6 flex-1">
        {chatRooms.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <MessageCircle className="w-16 h-16 mx-auto mb-4 opacity-50" />
            <p className="mb-4 text-lg font-medium">No conversations yet</p>
            <p className="text-sm">Messages will appear here once you book an experience with a buddy.</p>
            <Button variant="outline" className="mt-4" onClick={() => navigate("/")}>
              Explore Tours
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-280px)]">
            {/* Chat Room List */}
            <Card className="shadow-card lg:col-span-1">
              <CardContent className="p-0">
                <div className="p-4 border-b border-border">
                  <h3 className="font-semibold text-foreground">Conversations</h3>
                </div>
                <ScrollArea className="h-[calc(100vh-360px)]">
                  {chatRooms.map((room) => (
                    <div
                      key={room.bookingId}
                      onClick={() => setSelectedBookingId(room.bookingId)}
                      className={`p-4 border-b border-border cursor-pointer hover:bg-muted/50 transition-colors ${
                        selectedBookingId === room.bookingId ? "bg-foreground/10 dark:bg-foreground/10" : ""
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="relative flex-shrink-0">
                          <Avatar className="w-10 h-10">
                            <AvatarImage src={room.otherUserAvatar || undefined} />
                            <AvatarFallback className="bg-secondary text-sm">
                              {room.otherUserName.charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                          {room.unreadCount > 0 && (
                            <span className="absolute -top-1 -right-1 w-5 h-5 bg-nature rounded-full text-xs flex items-center justify-center text-white font-medium">
                              {room.unreadCount}
                            </span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          {/* Package name */}
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-semibold text-foreground truncate text-sm">
                              {room.experienceName}
                            </p>
                            <Badge 
                              variant="outline" 
                              className={`text-xs py-0 capitalize flex-shrink-0 ${getStatusColor(room.status)}`}
                            >
                              {room.status}
                            </Badge>
                          </div>
                          
                          {/* Buddy name & trip date */}
                          <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                            <span className="truncate">{room.otherUserName}</span>
                            <span>•</span>
                            <div className="flex items-center gap-1 flex-shrink-0">
                              <Calendar className="w-3 h-3" />
                              <span>{formatBookingDate(room.bookingDate)}</span>
                            </div>
                          </div>
                          
                          {/* Last message preview */}
                          {room.lastMessage && (
                            <div className="flex items-center justify-between gap-2 mt-1.5">
                              <p className="text-xs text-muted-foreground truncate">
                                {room.lastMessage}
                              </p>
                              <span className="text-xs text-muted-foreground flex-shrink-0">
                                {formatLastMessageTime(room.lastMessageTime)}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </ScrollArea>
              </CardContent>
            </Card>

            {/* Chat Area */}
            <Card className="shadow-card lg:col-span-2 flex flex-col h-[calc(100vh-280px)]">
              {selectedRoom ? (
                <>
                  {/* Chat Header */}
                  <div className="p-4 border-b border-border flex-shrink-0">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Avatar className="w-10 h-10">
                          <AvatarImage src={selectedRoom.otherUserAvatar || undefined} />
                          <AvatarFallback className="bg-secondary">
                            {selectedRoom.otherUserName.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-semibold text-foreground">{selectedRoom.otherUserName}</p>
                          <p className="text-xs text-muted-foreground">Local Buddy</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setReportDialogOpen(true)}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <Flag className="w-4 h-4 mr-1" />
                          Report
                        </Button>
                        <div className="text-right">
                          <p className="text-sm font-medium text-foreground">{selectedRoom.experienceName}</p>
                          <div className="flex items-center gap-2 justify-end mt-0.5">
                            <span className="text-xs text-muted-foreground">
                              {formatBookingDate(selectedRoom.bookingDate)} • {formatTimeDisplay(selectedRoom.startTime)}
                            </span>
                            <Badge 
                              variant="outline" 
                              className={`text-xs py-0 capitalize ${getStatusColor(selectedRoom.status)}`}
                            >
                              {selectedRoom.status}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Messages */}
                  <ScrollArea className="flex-1 min-h-0">
                    <div className="p-4 space-y-3">
                      {messages.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground">
                          <p>No messages yet. Start the conversation!</p>
                        </div>
                      ) : (
                        messages.map((msg) => (
                          <div
                            key={msg.id}
                            className={`flex group ${msg.sender_id === user?.id ? "justify-end" : "justify-start"}`}
                          >
                            <div className="relative">
                              <div
                                className={`max-w-[70%] rounded-2xl px-4 py-2 ${
                                  msg.sender_id === user?.id
                                    ? "bg-primary text-primary-foreground"
                                    : "bg-muted text-foreground"
                                }`}
                              >
                                <p className="text-sm">{msg.content}</p>
                                <div className={`flex items-center gap-1 mt-1 ${
                                  msg.sender_id === user?.id ? "justify-end" : ""
                                }`}>
                                  <p
                                    className={`text-xs ${
                                      msg.sender_id === user?.id ? "text-primary-foreground/70" : "text-muted-foreground"
                                    }`}
                                  >
                                    {formatMessageTime(msg.created_at)}
                                  </p>
                                  {/* Read receipt for sent messages */}
                                  {msg.sender_id === user?.id && (
                                    <span className={`text-xs ${msg.is_read ? "text-sky-400" : "text-primary-foreground/50"}`}>
                                      {msg.is_read ? "✓✓" : "✓"}
                                    </span>
                                  )}
                                </div>
                              </div>
                              {/* Flag button for received messages */}
                              {msg.sender_id !== user?.id && (
                                <button
                                  onClick={() => {
                                    setMessageToFlag({
                                      id: msg.id,
                                      content: msg.content,
                                      senderName: selectedRoom?.otherUserName || "User",
                                    });
                                    setFlagDialogOpen(true);
                                  }}
                                  className="absolute -right-6 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-destructive/10"
                                  title="Flag message"
                                >
                                  <AlertTriangle className="w-3.5 h-3.5 text-muted-foreground hover:text-destructive" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                      <div ref={messagesEndRef} />
                    </div>
                  </ScrollArea>

                  {/* Message Input */}
                  <div className="p-4 border-t border-border flex-shrink-0">
                    {messagingAllowed ? (
                      <div className="flex gap-2">
                        <Input
                          value={newMessage}
                          onChange={(e) => setNewMessage(e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSendMessage()}
                          placeholder="Type your message..."
                          className="flex-1"
                          disabled={isSending}
                        />
                        <Button 
                          onClick={handleSendMessage} 
                          size="icon"
                          disabled={isSending || !newMessage.trim()}
                        >
                          <Send className="w-4 h-4" />
                        </Button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-center gap-2 text-muted-foreground py-2">
                        <Lock className="w-4 h-4" />
                        <span className="text-sm">
                          {selectedRoom.status === "completed" 
                            ? "Chat closed - booking completed over 12 hours ago"
                            : "Chat not available for this booking status"
                          }
                        </span>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center text-muted-foreground">
                  <div className="text-center">
                    <MessageCircle className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>Select a conversation to start chatting</p>
                  </div>
                </div>
              )}
            </Card>
          </div>
        )}
      </div>

      {/* Report Dialog */}
      <ReportUserDialog
        open={reportDialogOpen}
        onOpenChange={setReportDialogOpen}
        reportedUserId={selectedRoom?.otherUserId}
        reportedUserName={selectedRoom?.otherUserName}
        reportedBookingId={selectedBookingId || undefined}
        context="chat"
      />

      {/* Flag Message Dialog */}
      <FlagMessageDialog
        open={flagDialogOpen}
        onOpenChange={setFlagDialogOpen}
        messageId={messageToFlag?.id || null}
        messageContent={messageToFlag?.content || null}
        senderName={messageToFlag?.senderName || null}
      />
    </div>
  );
};

export default TouristMessages;
