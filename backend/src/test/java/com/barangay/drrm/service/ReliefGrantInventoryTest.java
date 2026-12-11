package com.barangay.drrm.service;

import com.barangay.drrm.controller.AdminReliefQueueController;
import com.barangay.drrm.model.Bundle;
import com.barangay.drrm.model.ReliefRequest;
import com.barangay.drrm.model.StockTransaction;
import com.barangay.drrm.model.TransactionType;
import com.barangay.drrm.repository.BundleConsumptionRepository;
import com.barangay.drrm.repository.BundleRepository;
import com.barangay.drrm.repository.InventoryItemRepository;
import com.barangay.drrm.repository.ReliefRequestRepository;
import com.barangay.drrm.repository.StockTransactionRepository;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ReliefGrantInventoryTest {

    @Test
    void grantingReliefSubtractsOneBundlePerFamilyAndLogsTransaction() {
        BundleRepository bundleRepository = mock(BundleRepository.class);
        StockTransactionRepository txRepository = mock(StockTransactionRepository.class);
        InventoryService inventoryService = mock(InventoryService.class);
        BundleService bundleService = new BundleService(
                bundleRepository,
                mock(InventoryItemRepository.class),
                inventoryService,
                mock(BundleConsumptionRepository.class),
                txRepository
        );

        Bundle bundle = new Bundle("BND-001", "Family Food Pack", "Standard relief kit");
        bundle.setId(10L);
        bundle.setAssembledCount(3);

        when(bundleRepository.findAll()).thenReturn(List.of(bundle));
        when(bundleRepository.save(any(Bundle.class))).thenAnswer(inv -> inv.getArgument(0));
        when(txRepository.save(any(StockTransaction.class))).thenAnswer(inv -> inv.getArgument(0));

        ReliefRequestRepository requestRepository = mock(ReliefRequestRepository.class);
        ReliefRequest req = new ReliefRequest();
        req.setReferenceNumber("01-00001-2026");
        req.setRepresentativeName("Juan Dela Cruz");
        req.setClaimStatus("UNCLAIMED");
        when(requestRepository.findById(1L)).thenReturn(Optional.of(req));

        bundleService.grantOneReliefBundle(req.getReferenceNumber(), req.getRepresentativeName());
        assertThat(bundle.getAssembledCount()).isEqualTo(2);
        verify(txRepository).save(any(StockTransaction.class));

        AdminReliefQueueController controller = new AdminReliefQueueController(
                requestRepository,
                mock(QueueOrderService.class),
                mock(ReliefBatchService.class),
                mock(IdUploadStorage.class),
                mock(ReliefBundleService.class),
                mock(ReliefEnrolmentService.class),
                mock(HouseholdDetailsService.class)
        );

        var response = controller.markClaimed(1L);
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
        assertThat(req.getClaimStatus()).isEqualTo("CLAIMED");

        // Idempotent: calling claim again on an already-claimed request returns 204.
        assertThat(controller.markClaimed(1L).getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
    }

    @Test
    void grantingReliefFailsWithConflictWhenNoAssembledBundlesExist() {
        BundleRepository bundleRepository = mock(BundleRepository.class);
        StockTransactionRepository txRepository = mock(StockTransactionRepository.class);
        BundleService bundleService = new BundleService(
                bundleRepository,
                mock(InventoryItemRepository.class),
                mock(InventoryService.class),
                mock(BundleConsumptionRepository.class),
                txRepository
        );

        Bundle emptyBundle = new Bundle("BND-001", "Family Food Pack", "Standard relief kit");
        emptyBundle.setId(10L);
        emptyBundle.setAssembledCount(0);
        when(bundleRepository.findAll()).thenReturn(List.of(emptyBundle));

        assertThatThrownBy(() -> bundleService.grantOneReliefBundle("01-00001-2026", "Juan Dela Cruz"))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("No assembled relief bundles are available in inventory");

        verify(txRepository, never()).save(any());
    }
}
