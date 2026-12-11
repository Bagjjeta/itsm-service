package com.itsm.service.service;

import com.itsm.service.dto.CommentResponse;
import com.itsm.service.dto.CreateCommentRequest;
import com.itsm.service.exception.BadRequestException;
import com.itsm.service.exception.ResourceNotFoundException;
import com.itsm.service.model.Comment;
import com.itsm.service.model.Role;
import com.itsm.service.model.Ticket;
import com.itsm.service.model.TicketStatus;
import com.itsm.service.model.User;
import com.itsm.service.repository.CommentRepository;
import com.itsm.service.repository.TicketRepository;
import com.itsm.service.security.CurrentUserService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CommentService {

    private final CommentRepository commentRepository;
    private final TicketRepository ticketRepository;
    private final CurrentUserService currentUserService;

    @Transactional
    public CommentResponse addComment(Long ticketId, CreateCommentRequest request) {
        User author = currentUserService.getCurrentUser();
        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Nie znaleziono zgłoszenia o ID: " + ticketId));

        ensureCanAccessTicket(ticket, author);

        if (ticket.getStatus() == TicketStatus.CLOSED) {
            throw new BadRequestException("Nie można dodać komentarza do zamkniętego zgłoszenia (CLOSED).");
        }

        if (request.content() == null || request.content().isBlank()) {
            throw new BadRequestException("Treść komentarza nie może być pusta.");
        }

        Comment comment = Comment.builder()
                .ticket(ticket)
                .author(author)
                .content(request.content())
                .build();

        Comment savedComment = commentRepository.save(comment);
        return CommentResponse.fromEntity(savedComment);
    }

    @Transactional
    public List<CommentResponse> getCommentsByTicketId(Long ticketId) {
        User currentUser = currentUserService.getCurrentUser();
        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Nie znaleziono zgłoszenia o ID: " + ticketId));

        ensureCanAccessTicket(ticket, currentUser);

        return commentRepository.findByTicketIdOrderByCreatedAtAsc(ticketId).stream()
                .map(CommentResponse::fromEntity)
                .toList();
    }

    @Transactional
    public void deleteComment(Long commentId) {
        if (!commentRepository.existsById(commentId)) {
            throw new ResourceNotFoundException("Nie znaleziono komentarza o ID: " + commentId);
        }
        commentRepository.deleteById(commentId);
    }

    private void ensureCanAccessTicket(Ticket ticket, User currentUser) {
        if (currentUser.getRole() == Role.EMPLOYEE
                && !ticket.getReporter().getId().equals(currentUser.getId())) {
            throw new AccessDeniedException("Brak dostępu do komentarzy tego zgłoszenia.");
        }
    }
}