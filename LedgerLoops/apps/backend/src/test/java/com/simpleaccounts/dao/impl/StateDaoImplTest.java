package com.simpleaccounts.dao.impl;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

import com.simpleaccounts.constant.dbfilter.StateFilterEnum;
import com.simpleaccounts.entity.Country;
import com.simpleaccounts.entity.State;
import jakarta.persistence.EntityManager;
import jakarta.persistence.TypedQuery;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Path;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

@ExtendWith(MockitoExtension.class)
class StateDaoImplTest {

	@Mock
	private EntityManager entityManager;

	@Mock
	private CriteriaBuilder criteriaBuilder;

	@Mock
	private CriteriaQuery<State> criteriaQuery;

	@Mock
	private Root<State> root;

	@Mock
	private Path<Object> countryPath;

	@Mock
	private Predicate predicate;

	@Mock
	private TypedQuery<State> typedQuery;

	@InjectMocks
	private StateDaoImpl stateDao;

	@BeforeEach
	void setUp() {
		ReflectionTestUtils.setField(stateDao, "entityManager", entityManager);
		ReflectionTestUtils.setField(stateDao, "entityClass", State.class);
	}

	@Test
	void filtersByDetachedCountryWithoutCallingItsToString() {
		Country country = new Country() {
			@Override
			public String toString() {
				throw new AssertionError("Detached country must not be stringified.");
			}
		};
		country.setCountryCode(166);
		when(entityManager.getCriteriaBuilder()).thenReturn(criteriaBuilder);
		when(criteriaBuilder.createQuery(State.class)).thenReturn(criteriaQuery);
		when(criteriaQuery.from(State.class)).thenReturn(root);
		when(root.get("country")).thenReturn(countryPath);
		when(criteriaBuilder.equal(countryPath, country)).thenReturn(predicate);
		when(entityManager.createQuery(criteriaQuery)).thenReturn(typedQuery);
		when(typedQuery.getResultList()).thenReturn(List.of());

		List<State> states = stateDao.getstateList(Map.of(StateFilterEnum.COUNTRY, country));

		assertThat(states).isEmpty();
	}
}
